import { describe, test, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import InterventionIcon from './InterventionIcon';
import WeatherAlert from './WeatherAlert';

afterEach(cleanup);

describe('InterventionIcon', () => {
  test('affiche une pastille propre au type, avec son nom en infobulle', () => {
    render(<InterventionIcon type="Arrosage" />);
    const icon = screen.getByTestId('intervention-icon');
    expect(icon.getAttribute('title')).toBe('Arrosage');
    expect(icon.className).toContain('bg-sky-100');
    expect(icon.querySelector('svg')).not.toBeNull();
  });

  test('un traitement phytosanitaire a une autre couleur qu’un arrosage', () => {
    render(<InterventionIcon type="Traitement phytosanitaire" />);
    expect(screen.getByTestId('intervention-icon').className).toContain('bg-rose-100');
  });
});

describe('WeatherAlert', () => {
  test('affiche le niveau, le type et le message de l’alerte', () => {
    render(
      <WeatherAlert
        alert={{
          type: 'gel',
          severity: 'danger',
          source: 'prevision',
          message: '❄️ Risque de gel sur "Oliveraie Nord" le mardi 15 décembre à 07:00 : -1,4 °C prévus',
        }}
      />
    );
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Alerte critique · Gel');
    expect(alert.textContent).toContain('Oliveraie Nord');
    expect(alert.className).toContain('bg-red-50');
  });
});
