export interface WorldEvent {
  day: number;
  type: 'harvest' | 'forage' | 'hunt' | 'wolf_attack' | 'disease' | 'birth' | 'natural_death' | 'murder' | 'repair' | 'festival' | 'trade' | 'rationing';
  summary: string;
  actors: string[];
  data?: Record<string, any>;
}