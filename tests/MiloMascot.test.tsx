import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { MiloMascot } from '@/components/MiloMascot';

describe('MiloMascot', () => {
  it('renders with accessible label and handles tap interaction', async () => {
    const onTap = jest.fn();
    const { getByRole } = await render(
      <MiloMascot state="greeting" reducedMotion={true} onTap={onTap} />,
    );
    const button = getByRole('button');
    expect(button.props.accessibilityLabel).toContain('Milo the red panda');
    await fireEvent.press(button);
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
