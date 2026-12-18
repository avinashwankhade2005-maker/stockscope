import numpy as np
import pandas as pd


def _safe_float(val):
    if val is None or (isinstance(val, float) and (np.isnan(val) or np.isinf(val))):
        return None
    try:
        f = float(val)
        return None if (np.isnan(f) or np.isinf(f)) else round(f, 4)
    except (TypeError, ValueError):
        return None


def compute_technical_indicators(df: pd.DataFrame) -> dict:
    """
    Compute SMA (20, 50, 200), RSI (14), and MACD (12, 26, 9) from an OHLCV DataFrame.
    Expects columns: Open, High, Low, Close, Volume and DatetimeIndex.
    """
    if df is None or df.empty or "Close" not in df.columns:
        return {"series": [], "latest": {}, "signals": []}

    data = df.copy()
    close = data["Close"].astype(float)

    # Simple Moving Averages
    data["SMA20"] = close.rolling(window=20, min_periods=1).mean()
    data["SMA50"] = close.rolling(window=50, min_periods=1).mean()
    data["SMA200"] = close.rolling(window=200, min_periods=1).mean()

    # RSI (14) using Wilder's smoothing (EMA alpha=1/14)
    delta = close.diff()
    gain = delta.clip(lower=0.0)
    loss = -delta.clip(upper=0.0)
    avg_gain = gain.ewm(alpha=1 / 14, min_periods=14, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1 / 14, min_periods=14, adjust=False).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    data["RSI14"] = 100.0 - (100.0 / (1.0 + rs))
    data.loc[avg_loss == 0, "RSI14"] = 100.0

    # MACD (12, 26, 9)
    ema12 = close.ewm(span=12, adjust=False).mean()
    ema26 = close.ewm(span=26, adjust=False).mean()
    data["MACD"] = ema12 - ema26
    data["MACD_Signal"] = data["MACD"].ewm(span=9, adjust=False).mean()
    data["MACD_Hist"] = data["MACD"] - data["MACD_Signal"]

    series = []
    for idx, row in data.iterrows():
        date_str = idx.strftime("%Y-%m-%d") if hasattr(idx, "strftime") else str(idx)
        series.append(
            {
                "date": date_str,
                "open": _safe_float(row.get("Open")),
                "high": _safe_float(row.get("High")),
                "low": _safe_float(row.get("Low")),
                "close": _safe_float(row.get("Close")),
                "volume": int(row["Volume"]) if pd.notna(row.get("Volume")) else 0,
                "sma20": _safe_float(row.get("SMA20")),
                "sma50": _safe_float(row.get("SMA50")),
                "sma200": _safe_float(row.get("SMA200")),
                "rsi14": _safe_float(row.get("RSI14")),
                "macd": _safe_float(row.get("MACD")),
                "macd_signal": _safe_float(row.get("MACD_Signal")),
                "macd_hist": _safe_float(row.get("MACD_Hist")),
            }
        )

    latest_row = series[-1] if series else {}
    signals = []
    rsi_val = latest_row.get("rsi14")
    if rsi_val is not None:
        if rsi_val >= 70:
            signals.append({"indicator": "RSI (14)", "status": "Overbought", "bias": "bearish", "value": rsi_val})
        elif rsi_val <= 30:
            signals.append({"indicator": "RSI (14)", "status": "Oversold", "bias": "bullish", "value": rsi_val})
        else:
            signals.append({"indicator": "RSI (14)", "status": "Neutral", "bias": "neutral", "value": rsi_val})

    macd_val = latest_row.get("macd")
    macd_sig = latest_row.get("macd_signal")
    if macd_val is not None and macd_sig is not None:
        if macd_val > macd_sig:
            signals.append({"indicator": "MACD (12,26,9)", "status": "Bullish Crossover", "bias": "bullish", "value": round(macd_val - macd_sig, 4)})
        else:
            signals.append({"indicator": "MACD (12,26,9)", "status": "Bearish Momentum", "bias": "bearish", "value": round(macd_val - macd_sig, 4)})

    close_val = latest_row.get("close")
    sma50_val = latest_row.get("sma50")
    sma200_val = latest_row.get("sma200")
    if close_val is not None and sma50_val is not None:
        if close_val > sma50_val:
            signals.append({"indicator": "Price vs SMA 50", "status": "Above 50-DMA", "bias": "bullish", "value": sma50_val})
        else:
            signals.append({"indicator": "Price vs SMA 50", "status": "Below 50-DMA", "bias": "bearish", "value": sma50_val})
    if sma50_val is not None and sma200_val is not None:
        if sma50_val > sma200_val:
            signals.append({"indicator": "SMA 50/200", "status": "Golden Cross Regime", "bias": "bullish", "value": round(sma50_val - sma200_val, 2)})
        else:
            signals.append({"indicator": "SMA 50/200", "status": "Death Cross Regime", "bias": "bearish", "value": round(sma50_val - sma200_val, 2)})

    return {
        "series": series,
        "latest": latest_row,
        "signals": signals,
    }
