import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { predictionService } from '../services/predictionService';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { BucketType } from '../types/prediction';

export function usePredictions(matchId: string) {
  const token = useAuthStore((s) => s.token);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const myMatchPredictions = useQuery({
    queryKey: ['my-predictions', matchId],
    queryFn: () => predictionService.getMyMatchPredictions(matchId),
    enabled: Boolean(token && matchId),
  });

  const submitMutation = useMutation({
    mutationFn: (payload: { innings: number; over: number; bucket: BucketType }) =>
      predictionService.submitPrediction(matchId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-predictions', matchId] });
      addToast('Prediction locked in!', 'success');
    },
    onError: (err: Error) => {
      addToast(err.message || 'Could not submit prediction', 'error');
    },
  });

  return {
    predictions: myMatchPredictions.data || [],
    isLoading: myMatchPredictions.isLoading,
    submitPrediction: submitMutation.mutateAsync,
    isSubmitting: submitMutation.isPending,
  };
}
