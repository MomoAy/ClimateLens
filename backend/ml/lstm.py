import logging

import numpy as np
import torch
from torch import nn

logger = logging.getLogger(__name__)

WINDOW = 10  # the model sees the last 10 years to predict the next one
HIDDEN_SIZE = 32
EPOCHS = 300
LEARNING_RATE = 0.01
SEED = 42


class Scaler:
    """Standardize with the mean / std of the data it was fitted on (train only)."""

    def __init__(self, values: np.ndarray):
        self.mean = float(values.mean())
        self.std = float(values.std())

    def transform(self, values):
        return (np.asarray(values, dtype=np.float32) - self.mean) / self.std

    def inverse(self, values):
        return np.asarray(values, dtype=np.float32) * self.std + self.mean


class LSTMForecaster(nn.Module):
    def __init__(self, hidden_size: int = HIDDEN_SIZE):
        super().__init__()
        self.lstm = nn.LSTM(input_size=1, hidden_size=hidden_size, num_layers=1, batch_first=True)
        self.head = nn.Linear(hidden_size, 1)

    def forward(self, x):
        # x: (batch, WINDOW, 1) -> output: (batch, WINDOW, hidden)
        output, _ = self.lstm(x)
        # Keep the hidden state of the last year only, map it to one value.
        return self.head(output[:, -1, :])  # (batch, 1)


def make_windows(values: np.ndarray, window: int = WINDOW):
    """Sliding windows: X[i] = values[i : i + window], y[i] = values[i + window]."""
    X = np.stack([values[i : i + window] for i in range(len(values) - window)])
    y = values[window:]
    return (
        torch.tensor(X, dtype=torch.float32).unsqueeze(-1),  # (n, window, 1)
        torch.tensor(y, dtype=torch.float32).unsqueeze(-1),  # (n, 1)
    )


def train_lstm(values_norm: np.ndarray, epochs: int = EPOCHS) -> LSTMForecaster:
    """Train on every window of an already normalized series (full batch)."""
    torch.manual_seed(SEED)
    model = LSTMForecaster()
    X, y = make_windows(values_norm)
    optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)
    loss_fn = nn.MSELoss()

    model.train()
    for epoch in range(1, epochs + 1):
        optimizer.zero_grad()
        loss = loss_fn(model(X), y)
        loss.backward()
        optimizer.step()
        if epoch == 1 or epoch % 50 == 0:
            logger.info("epoch %3d/%d  train MSE (normalized) = %.4f", epoch, epochs, loss.item())
    return model


def predict_one_step(model: LSTMForecaster, values_norm: np.ndarray, target_idx: np.ndarray):
    """Predict values_norm[t] from the 10 actual values before it, for each t."""
    X = torch.tensor(
        np.stack([values_norm[t - WINDOW : t] for t in target_idx]), dtype=torch.float32
    ).unsqueeze(-1)
    model.eval()
    with torch.no_grad():
        return model(X).squeeze(-1).numpy()


def forecast_recursive(model: LSTMForecaster, values_norm: np.ndarray, horizon: int):
    """Predict `horizon` years ahead, feeding each prediction back as an input."""
    window = list(values_norm[-WINDOW:])
    predictions = []
    model.eval()
    with torch.no_grad():
        for _ in range(horizon):
            x = torch.tensor(window[-WINDOW:], dtype=torch.float32).view(1, WINDOW, 1)
            next_value = model(x).item()
            predictions.append(next_value)
            window.append(next_value)
    return np.array(predictions, dtype=np.float32)
