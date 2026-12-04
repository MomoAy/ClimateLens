import numpy as np


def persistence(values: np.ndarray, target_idx: np.ndarray) -> np.ndarray:
    """Predict each year with the actual value of the year before."""
    return values[target_idx - 1]


def fit_linear(years: np.ndarray, values: np.ndarray):
    """Least-squares line value = slope * year + intercept."""
    slope, intercept = np.polyfit(years, values, deg=1)
    return slope, intercept


def predict_linear(coefs, years: np.ndarray) -> np.ndarray:
    slope, intercept = coefs
    return slope * years + intercept
