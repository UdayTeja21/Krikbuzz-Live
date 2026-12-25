export interface ChatMessage {
  id: number;
  user_id: number;
  user_name: string;
  avatar_color: string;
  match_id: string;
  message: string;
  moderation_status: string;
  created_at: string;
}
