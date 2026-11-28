import type { Preview } from '@storybook/react';
import '../src/tokens/theme.css';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      element: '#storybook-root',
      config: {
        rules: [
          {
            id: 'color-contrast',
            enabled: true,
          },
        ],
      },
    },
    backgrounds: {
      default: 'fintech-light',
      values: [
        { name: 'fintech-light', value: '#f8fafc' },
        { name: 'surface-white', value: '#ffffff' },
        { name: 'fintech-dark', value: '#0f172a' },
      ],
    },
  },
};

export default preview;
