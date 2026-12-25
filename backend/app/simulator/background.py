from datetime import datetime, timezone
import asyncio
import logging
import uuid

from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import AsyncSessionLocal
from app.models.innings import Innings
from app.models.match import Match
from app.simulator.engine import simulate_single_delivery
from app.websocket.redis_pubsub import redis_coordinator

logger = logging.getLogger(__name__)


class SimulatorRunner:
    """Runs the continuous live ball simulator for the 'demo' match with distributed lock safety."""

    def __init__(self) -> None:
        self._task: asyncio.Task | None = None
        self._stop_event = asyncio.Event()
        self._owner_id = str(uuid.uuid4())
        self._lock_key = "lock:simulator:demo"

    def start(self) -> None:
        settings = get_settings()
        if not settings.ENABLE_SIMULATOR:
            logger.info("Simulator disabled by configuration.")
            return
        if self._task is None or self._task.done():
            self._stop_event.clear()
            self._task = asyncio.create_task(self._run_loop())
            logger.info("Started live ball simulator loop (interval=%.1fs).", settings.SIMULATOR_INTERVAL_SECONDS)

    async def stop(self) -> None:
        self._stop_event.set()
        if self._task and not self._task.done():
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        await redis_coordinator.release_lock(self._lock_key, self._owner_id)

    async def _run_loop(self) -> None:
        settings = get_settings()
        interval = max(1.0, settings.SIMULATOR_INTERVAL_SECONDS)
        while not self._stop_event.is_set():
            try:
                acquired = await redis_coordinator.acquire_lock(
                    self._lock_key, self._owner_id, ttl_seconds=int(interval * 4) + 5
                )
                if not acquired:
                    acquired = await redis_coordinator.renew_lock(
                        self._lock_key, self._owner_id, ttl_seconds=int(interval * 4) + 5
                    )

                if acquired:
                    async with AsyncSessionLocal() as db:
                        # Promote any upcoming match whose start_time has arrived
                        now = datetime.now(timezone.utc)
                        upcoming_res = await db.execute(
                            select(Match).where(
                                Match.status == "upcoming",
                                Match.start_time <= now,
                            )
                        )
                        promoted = False
                        for up_match in upcoming_res.scalars().all():
                            up_match.status = "live"
                            up_match.current_innings = 1
                            up_match.toss_info = f"{up_match.team_a} won the toss and elected to bat"
                            inn_check = await db.execute(
                                select(Innings).where(Innings.match_id == up_match.id)
                            )
                            if inn_check.scalar_one_or_none() is None:
                                db.add(
                                    Innings(
                                        match_id=up_match.id,
                                        innings_number=1,
                                        batting_team=up_match.team_a,
                                        bowling_team=up_match.team_b,
                                        status="in_progress",
                                    )
                                )
                            promoted = True
                        if promoted:
                            await db.commit()

                        live_res = await db.execute(
                            select(Match.id).where(Match.status == "live")
                        )
                        live_ids = [row[0] for row in live_res.all()]
                        if not live_ids:
                            live_ids = ["demo"]

                    for mid in live_ids:
                        async with AsyncSessionLocal() as db:
                            await simulate_single_delivery(db, match_id=mid)
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                logger.error("Simulator tick error: %s", exc)

            try:
                await asyncio.wait_for(self._stop_event.wait(), timeout=interval)
            except asyncio.TimeoutError:
                pass


simulator_runner = SimulatorRunner()
