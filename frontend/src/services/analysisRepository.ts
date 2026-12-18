import type { AnalysisRecord } from '../types/forensics';
import { requireSupabase } from './supabaseClient';

export const analysisRepository = {
  async upsert(userId: string, record: AnalysisRecord): Promise<void> {
    const { error } = await requireSupabase()
      .from('analyses')
      .upsert({ user_id: userId, analysis_id: record.id, record }, { onConflict: 'user_id,analysis_id' });
    if (error) throw error;
  },

  async list(userId: string): Promise<AnalysisRecord[]> {
    const { data, error } = await requireSupabase()
      .from('analyses')
      .select('record')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => row.record as AnalysisRecord);
  },

  async get(userId: string, analysisId: string): Promise<AnalysisRecord | null> {
    const { data, error } = await requireSupabase()
      .from('analyses')
      .select('record')
      .eq('user_id', userId)
      .eq('analysis_id', analysisId)
      .maybeSingle();
    if (error) throw error;
    return data ? (data.record as AnalysisRecord) : null;
  },
};
