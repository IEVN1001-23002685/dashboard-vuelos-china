import sys
import json
import pandas as pd
from prophet import Prophet


def predict(history: list[dict], days: int = 30) -> list[dict]:
    if len(history) < 7:
        return _mock_prediction(history, days)

    df = pd.DataFrame(history)
    df.columns = ['ds', 'y']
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

    last_price = history[-1]['price'] if history else 800
    last_date = (
        datetime.fromisoformat(history[-1]['ds'])
        if history and 'ds' in history[-1]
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
