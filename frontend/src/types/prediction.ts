export type BucketType = '0-5' | '6-10' | '11+';

export interface Prediction {
  id: number;
  user_id: number;
  match_id: string;
  innings: number;
  over_number: number;
  bucket: BucketType;
  actual_runs?: number | null;
  points_awarded: number;
  status: 'pending' | 'exact' | 'adjacent' | 'missed' | string;
  created_at: string;
}
