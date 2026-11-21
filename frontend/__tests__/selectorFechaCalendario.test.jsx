import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SelectorFechaCalendario } from '@/components/SelectorFechaCalendario';

describe('SelectorFechaCalendario', () => {
  it('despliega el calendario al tocar el campo (sin input de texto) y permite confirmar una fecha futura', async () => {
    const alCambiar = jest.fn();
    const fechaInicial = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
    fechaInicial.setHours(21, 0, 0, 0);

    await render(
      <SelectorFechaCalendario
        valor={fechaInicial.toISOString()}
        alCambiar={alCambiar}
      />
    );

    // No debe existir ningún TextInput para tipear la fecha manualmente
    expect(screen.queryByPlaceholderText(/AAAA-MM-DD/i)).toBeNull();

    // Abrir el modal del calendario
    const botonDisparador = screen.getByLabelText(
      /Seleccionar fecha y hora en el calendario/i
    );
    await fireEvent.press(botonDisparador);

    expect(screen.getByText('Elegir fecha y hora')).toBeTruthy();

    // Avanzar al mes siguiente para elegir el día 15 (siempre futuro)
    await fireEvent.press(screen.getByLabelText('Mes siguiente'));
    await fireEvent.press(screen.getByText('15'));

    // Elegir horario rápido 20:00
    await fireEvent.press(screen.getByLabelText('Fijar horario 20:00'));

    // Confirmar
    await fireEvent.press(
      screen.getByLabelText('Confirmar fecha seleccionada')
    );

    expect(alCambiar).toHaveBeenCalledTimes(1);
    const fechaConfirmada = new Date(alCambiar.mock.calls[0][0]);
    expect(fechaConfirmada.getDate()).toBe(15);
    expect(fechaConfirmada.getHours()).toBe(20);
    expect(fechaConfirmada.getMinutes()).toBe(0);
    expect(fechaConfirmada.getTime()).toBeGreaterThan(Date.now());
  });
});
