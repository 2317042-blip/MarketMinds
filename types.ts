
export enum Role {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system'
}

export interface CryptoData {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_percentage_24h: number;
  last_updated: string;
}

export interface ChatMessage {
  id: string;
  role: Role;
  text: string;
  isThinking?: boolean;
  toolResult?: CryptoData | null; // If the message involved a tool call
}

export interface ChartDataPoint {
  name: string;
  value: number;
}
