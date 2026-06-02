import '@testing-library/jest-dom';

jest.mock('react-apexcharts', () => {
  const React = require('react');
  return function MockChart() {
    return React.createElement('div', { 'data-testid': 'apex-chart-mock' });
  };
});

jest.mock('recharts', () => {
  const React = require('react');
  const Mock = ({ children }) => <div data-testid="chart-mock">{children}</div>;
  return {
    ResponsiveContainer: Mock,
    BarChart: Mock,
    Bar: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
    CartesianGrid: () => null,
    PieChart: Mock,
    Pie: ({ children }) => <div>{children}</div>,
    Cell: () => null,
    Legend: () => null,
  };
});

const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] ?? null,
    setItem: (key, value) => {
      store[key] = String(value);
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', { value: localStorageMock });
