export interface ForecastPoint {
  target_date: string; // ISO YYYY-MM-DD
  horizon_days: number; // 1, 2, 3, 7
  predicted_modal_price: number;
  confidence_lower: number;
  confidence_upper: number;
  direction: 'up' | 'down' | 'stable';
  confidence_score: number; // 0 to 1
}

export interface BacktestMetrics {
  sample_size: number;
  mae_inr: number; // Mean Absolute Error in Rupees
  rmse_inr: number; // Root Mean Square Error in Rupees
  mape_percent: number; // Mean Absolute Percentage Error (e.g. 2.8%)
  directional_accuracy_percent: number; // e.g. 84.5%
  benchmark_model: string;
}

export interface CommodityForecastResult {
  commodity_id: string;
  commodity_name: string;
  mandi_id: string;
  mandi_name: string;
  current_modal_price: number;
  as_of_date: string;
  forecast_3day: ForecastPoint;
  forecast_7day: ForecastPoint;
  historical_context: {
    rolling_7d_avg: number;
    rolling_30d_avg: number;
    price_change_7d_percent: number;
    market_trend: 'bullish' | 'bearish' | 'neutral';
  };
  backtest: BacktestMetrics;
  generated_at: string;
}

