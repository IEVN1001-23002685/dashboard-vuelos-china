import sys
import json
import pandas as pd
from prophet import Prophet


def predict(history: list[dict], days: int = 30) -> list[dict]:
    # El backend envia {ds, y}; antes se asumia que solo venian esas dos claves y
    # df.columns = [...] reventaba con cualquier campo extra.
    rows = [h for h in (history or []) if h.get('ds') is not None]
    days = max(1, min(90, int(days or 30)))

    if len(rows) < 7:
        return _mock_prediction(rows, days)

    df = pd.DataFrame(rows)
    if 'y' not in df.columns:
        df['y'] = [h.get('price') for h in rows]
    df = df[['ds', 'y']].copy()
    df['ds'] = pd.to_datetime(df['ds'])

    model = Prophet(
        yearly_seasonality=True,
        weekly_seasonality=True,
        daily_seasonality=False,
        changepoint_prior_scale=0.05,
    )
    model.fit(df)

    future = model.make_future_dataframe(periods=days)
    forecast = model.predict(future)

    result = forecast[['ds', 'yhat', 'yhat_lower', 'yhat_upper']].tail(days)
    result['ds'] = result['ds'].dt.strftime('%Y-%m-%d')
    return result.to_dict('records')


def _mock_prediction(history: list[dict], days: int) -> list[dict]:
    import random
    import math
    from datetime import datetime, timedelta

    # history usa la clave 'y' (ver predict()); se acepta 'price' por tolerancia.
    last = history[-1] if history else {}
    last_price = last.get('y', last.get('price')) or 800
    last_date = (
        datetime.fromisoformat(str(last['ds']))
        if last.get('ds')
        else datetime.now()
    )

    points = []
    for i in range(1, days + 1):
        date = last_date + timedelta(days=i)
        trend = math.sin(i / 7 * math.pi) * 50
        noise = (random.random() - 0.5) * 100
        yhat = last_price + trend + noise
        points.append({
            'ds': date.strftime('%Y-%m-%d'),
            'yhat': round(yhat),
            'yhat_lower': round(yhat - 100),
            'yhat_upper': round(yhat + 100),
        })
    return points


if __name__ == '__main__':
    data = json.loads(sys.stdin.read())
    result = predict(data.get('history', []), data.get('days', 30))
    print(json.dumps(result))
