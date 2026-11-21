import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isBefore,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { formatearFechaCompleta } from '@/lib/formato';
import { bordes, colores, espaciado, sombras, tipografia } from '@/tema';

const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const HORARIOS_RAPIDOS = [
  { etiqueta: '18:00', hora: 18, minuto: 0 },
  { etiqueta: '20:00', hora: 20, minuto: 0 },
  { etiqueta: '21:00', hora: 21, minuto: 0 },
  { etiqueta: '22:00', hora: 22, minuto: 0 },
];

function capitalizar(texto) {
  if (!texto) return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function construirFechaInicial(valor) {
  if (valor) {
    const parseada = new Date(valor);
    if (!Number.isNaN(parseada.getTime())) {
      return parseada;
    }
  }
  const defecto = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  defecto.setHours(21, 0, 0, 0);
  return defecto;
}

export function SelectorFechaCalendario({
  valor,
  alCambiar,
  etiquetaPlaceholder = 'Seleccioná fecha y hora',
  error = null,
}) {
  const [abierto, setAbierto] = useState(false);

  const fechaActual = useMemo(() => construirFechaInicial(valor), [valor]);
  const [mesVisible, setMesVisible] = useState(() => startOfMonth(fechaActual));
  const [diaBorrador, setDiaBorrador] = useState(() => fechaActual);
  const [horaBorrador, setHoraBorrador] = useState(() => fechaActual.getHours());
  const [minutoBorrador, setMinutoBorrador] = useState(() =>
    Math.floor(fechaActual.getMinutes() / 15) * 15
  );

  const hoy = startOfDay(new Date());
  const inicioMesActual = startOfMonth(hoy);

  const abrirCalendario = () => {
    const base = construirFechaInicial(valor);
    setMesVisible(startOfMonth(base));
    setDiaBorrador(base);
    setHoraBorrador(base.getHours());
    setMinutoBorrador(Math.floor(base.getMinutes() / 15) * 15);
    setAbierto(true);
  };

  const celdasCalendario = useMemo(() => {
    const inicio = startOfMonth(mesVisible);
    const fin = endOfMonth(mesVisible);
    const dias = eachDayOfInterval({ start: inicio, end: fin });
    // Lunes = 0, ..., Domingo = 6
    const desplazamientoInicio = (getDay(inicio) + 6) % 7;
    const vacios = Array.from({ length: desplazamientoInicio }, (_, idx) => ({
      clave: `vacio-${idx}`,
      dia: null,
    }));
    const items = dias.map((dia) => ({
      clave: dia.toISOString(),
      dia,
    }));
    return [...vacios, ...items];
  }, [mesVisible]);

  const fechaBorradorCompleta = useMemo(() => {
    const f = new Date(diaBorrador);
    f.setHours(horaBorrador, minutoBorrador, 0, 0);
    return f;
  }, [diaBorrador, horaBorrador, minutoBorrador]);

  const esFechaFuturaValida = fechaBorradorCompleta.getTime() > Date.now();
  const puedeRetrocederMes = !isSameMonth(mesVisible, inicioMesActual) && !isBefore(mesVisible, inicioMesActual);

  const ajustarHora = (delta) => {
    setHoraBorrador((prev) => (prev + delta + 24) % 24);
  };

  const ajustarMinuto = (delta) => {
    setMinutoBorrador((prev) => (prev + delta + 60) % 60);
  };

  const confirmarSeleccion = () => {
    if (!esFechaFuturaValida) return;
    alCambiar(fechaBorradorCompleta.toISOString());
    setAbierto(false);
  };

  const textoMostrado = valor
    ? formatearFechaCompleta(valor)
    : etiquetaPlaceholder;

  return (
    <View style={estilos.contenedor}>
      <Pressable
        onPress={abrirCalendario}
        accessibilityRole="button"
        accessibilityLabel={`Seleccionar fecha y hora en el calendario: ${textoMostrado}`}
        style={({ pressed }) => [
          estilos.disparador,
          error && estilos.disparadorError,
          pressed && estilos.disparadorPresionado,
        ]}
      >
        <View style={estilos.iconoIzquierda}>
          <Ionicons
            name="calendar-outline"
            size={20}
            color={colores.primarioTextoClaro}
          />
        </View>
        <View style={estilos.cuerpoDisparador}>
          <Text
            style={[
              estilos.textoFecha,
              !valor && estilos.textoPlaceholder,
            ]}
            numberOfLines={1}
          >
            {textoMostrado}
          </Text>
          <Text style={estilos.subtextoDisparador}>
            Tocá para elegir en el calendario
          </Text>
        </View>
        <Ionicons
          name="chevron-down"
          size={18}
          color={colores.textoSecundario}
        />
      </Pressable>

      {abierto ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setAbierto(false)}
        >
        <View style={estilos.fondoModal}>
          <View style={estilos.tarjetaModal}>
            <View style={estilos.cabeceraModal}>
              <Text style={estilos.tituloModal}>Elegir fecha y hora</Text>
              <Pressable
                onPress={() => setAbierto(false)}
                accessibilityRole="button"
                accessibilityLabel="Cerrar calendario"
                style={estilos.botonCerrar}
              >
                <Ionicons name="close" size={22} color={colores.texto} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={estilos.contenidoModal}
            >
              {/* Navegación de mes */}
              <View style={estilos.barraMes}>
                <Pressable
                  onPress={() =>
                    puedeRetrocederMes &&
                    setMesVisible((prev) => subMonths(prev, 1))
                  }
                  disabled={!puedeRetrocederMes}
                  accessibilityRole="button"
                  accessibilityLabel="Mes anterior"
                  style={[
                    estilos.botonMes,
                    !puedeRetrocederMes && estilos.botonMesDeshabilitado,
                  ]}
                >
                  <Ionicons
                    name="chevron-back"
                    size={20}
                    color={
                      puedeRetrocederMes
                        ? colores.texto
                        : colores.textoSecundario
                    }
                  />
                </Pressable>

                <Text style={estilos.tituloMes}>
                  {capitalizar(format(mesVisible, 'MMMM yyyy', { locale: es }))}
                </Text>

                <Pressable
                  onPress={() => setMesVisible((prev) => addMonths(prev, 1))}
                  accessibilityRole="button"
                  accessibilityLabel="Mes siguiente"
                  style={estilos.botonMes}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colores.texto}
                  />
                </Pressable>
              </View>

              {/* Cabecera de días de la semana */}
              <View style={estilos.filaSemana}>
                {DIAS_SEMANA.map((diaSemana) => (
                  <Text key={diaSemana} style={estilos.etiquetaSemana}>
                    {diaSemana}
                  </Text>
                ))}
              </View>

              {/* Grilla de días */}
              <View style={estilos.grillaDias}>
                {celdasCalendario.map((celda) => {
                  if (!celda.dia) {
                    return <View key={celda.clave} style={estilos.celdaDia} />;
                  }

                  const esPasado = isBefore(celda.dia, hoy);
                  const estaSeleccionado = isSameDay(celda.dia, diaBorrador);
                  const esHoy = isSameDay(celda.dia, hoy);

                  return (
                    <View key={celda.clave} style={estilos.celdaDia}>
                      <Pressable
                        onPress={() => !esPasado && setDiaBorrador(celda.dia)}
                        disabled={esPasado}
                        accessibilityRole="button"
                        accessibilityLabel={format(
                          celda.dia,
                          "d 'de' MMMM 'de' yyyy",
                          { locale: es }
                        )}
                        accessibilityState={{
                          selected: estaSeleccionado,
                          disabled: esPasado,
                        }}
                        style={[
                          estilos.botonDia,
                          esHoy && !estaSeleccionado && estilos.botonDiaHoy,
                          estaSeleccionado && estilos.botonDiaSeleccionado,
                          esPasado && estilos.botonDiaPasado,
                        ]}
                      >
                        <Text
                          style={[
                            estilos.textoDia,
                            estaSeleccionado && estilos.textoDiaSeleccionado,
                            esPasado && estilos.textoDiaPasado,
                          ]}
                        >
                          {format(celda.dia, 'd')}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>

              {/* Selector de horario */}
              <View style={estilos.seccionHora}>
                <Text style={estilos.tituloHora}>Horario del evento</Text>

                <View style={estilos.controlesHora}>
                  <View style={estilos.bloqueTiempo}>
                    <Text style={estilos.etiquetaTiempo}>Hora</Text>
                    <View style={estilos.filaStepper}>
                      <Pressable
                        onPress={() => ajustarHora(-1)}
                        accessibilityRole="button"
                        accessibilityLabel="Restar una hora"
                        style={estilos.botonStepper}
                      >
                        <Ionicons name="remove" size={18} color={colores.texto} />
                      </Pressable>
                      <Text style={estilos.valorTiempo}>
                        {String(horaBorrador).padStart(2, '0')}
                      </Text>
                      <Pressable
                        onPress={() => ajustarHora(1)}
                        accessibilityRole="button"
                        accessibilityLabel="Sumar una hora"
                        style={estilos.botonStepper}
                      >
                        <Ionicons name="add" size={18} color={colores.texto} />
                      </Pressable>
                    </View>
                  </View>

                  <Text style={estilos.separadorHora}>:</Text>

                  <View style={estilos.bloqueTiempo}>
                    <Text style={estilos.etiquetaTiempo}>Minutos</Text>
                    <View style={estilos.filaStepper}>
                      <Pressable
                        onPress={() => ajustarMinuto(-15)}
                        accessibilityRole="button"
                        accessibilityLabel="Restar 15 minutos"
                        style={estilos.botonStepper}
                      >
                        <Ionicons name="remove" size={18} color={colores.texto} />
                      </Pressable>
                      <Text style={estilos.valorTiempo}>
                        {String(minutoBorrador).padStart(2, '0')}
                      </Text>
                      <Pressable
                        onPress={() => ajustarMinuto(15)}
                        accessibilityRole="button"
                        accessibilityLabel="Sumar 15 minutos"
                        style={estilos.botonStepper}
                      >
                        <Ionicons name="add" size={18} color={colores.texto} />
                      </Pressable>
                    </View>
                  </View>
                </View>

                <View style={estilos.filaHorariosRapidos}>
                  {HORARIOS_RAPIDOS.map((item) => {
                    const activo =
                      horaBorrador === item.hora &&
                      minutoBorrador === item.minuto;
                    return (
                      <Pressable
                        key={item.etiqueta}
                        onPress={() => {
                          setHoraBorrador(item.hora);
                          setMinutoBorrador(item.minuto);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Fijar horario ${item.etiqueta}`}
                        accessibilityState={{ selected: activo }}
                        style={[
                          estilos.chipHora,
                          activo && estilos.chipHoraActiva,
                        ]}
                      >
                        <Text
                          style={[
                            estilos.textoChipHora,
                            activo && estilos.textoChipHoraActiva,
                          ]}
                        >
                          {item.etiqueta}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {!esFechaFuturaValida ? (
                <Text style={estilos.textoAdvertencia}>
                  Elegí una fecha y hora posterior al momento actual.
                </Text>
              ) : (
                <Text style={estilos.resumenSeleccion}>
                  Seleccionado: {formatearFechaCompleta(fechaBorradorCompleta.toISOString())}
                </Text>
              )}
            </ScrollView>

            <View style={estilos.pieModal}>
              <Pressable
                onPress={() => setAbierto(false)}
                accessibilityRole="button"
                accessibilityLabel="Cancelar selección de fecha"
                style={estilos.botonCancelar}
              >
                <Text style={estilos.textoCancelar}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={confirmarSeleccion}
                disabled={!esFechaFuturaValida}
                accessibilityRole="button"
                accessibilityLabel="Confirmar fecha seleccionada"
                accessibilityState={{ disabled: !esFechaFuturaValida }}
                style={[
                  estilos.botonConfirmar,
                  !esFechaFuturaValida && estilos.botonConfirmarDeshabilitado,
                ]}
              >
                <Text style={estilos.textoConfirmar}>Confirmar fecha</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    width: '100%',
  },
  disparador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado.md,
    minHeight: 54,
    backgroundColor: colores.fondo,
    borderRadius: bordes.md,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: espaciado.md,
    paddingVertical: espaciado.sm,
  },
  disparadorError: {
    borderColor: colores.peligro,
  },
  disparadorPresionado: {
    opacity: 0.88,
  },
  iconoIzquierda: {
    width: 36,
    height: 36,
    borderRadius: bordes.sm,
    backgroundColor: colores.primarioClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuerpoDisparador: {
    flex: 1,
    gap: 2,
  },
  textoFecha: {
    fontSize: tipografia.sm,
    fontWeight: '700',
    color: colores.texto,
  },
  textoPlaceholder: {
    color: colores.textoSecundario,
    fontWeight: '500',
  },
  subtextoDisparador: {
    fontSize: tipografia.xs,
    color: colores.textoSecundario,
  },
  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 31, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: espaciado.lg,
  },
  tarjetaModal: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: colores.superficie,
    borderRadius: bordes.lg,
    overflow: 'hidden',
    ...sombras.tarjeta,
  },
  cabeceraModal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: espaciado.lg,
    paddingVertical: espaciado.md,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  tituloModal: {
    fontSize: tipografia.md,
    fontWeight: '700',
    color: colores.texto,
  },
  botonCerrar: {
    width: 36,
    height: 36,
    borderRadius: bordes.completo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contenidoModal: {
    padding: espaciado.lg,
    gap: espaciado.md,
  },
  barraMes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  botonMes: {
    width: 38,
    height: 38,
    borderRadius: bordes.completo,
    backgroundColor: colores.fondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonMesDeshabilitado: {
    opacity: 0.35,
  },
  tituloMes: {
    fontSize: tipografia.md,
    fontWeight: '700',
    color: colores.texto,
  },
  filaSemana: {
    flexDirection: 'row',
  },
  etiquetaSemana: {
    width: '14.285%',
    textAlign: 'center',
    fontSize: tipografia.xs,
    fontWeight: '700',
    color: colores.textoSecundario,
  },
  grillaDias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  celdaDia: {
    width: '14.285%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  botonDia: {
    width: 38,
    height: 38,
    borderRadius: bordes.completo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonDiaHoy: {
    borderWidth: 1.5,
    borderColor: colores.primario,
  },
  botonDiaSeleccionado: {
    backgroundColor: colores.primario,
  },
  botonDiaPasado: {
    opacity: 0.3,
  },
  textoDia: {
    fontSize: tipografia.sm,
    fontWeight: '600',
    color: colores.texto,
  },
  textoDiaSeleccionado: {
    color: colores.textoPrimario,
    fontWeight: '700',
  },
  textoDiaPasado: {
    color: colores.textoSecundario,
  },
  seccionHora: {
    backgroundColor: colores.fondo,
    borderRadius: bordes.md,
    padding: espaciado.md,
    gap: espaciado.sm,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  tituloHora: {
    fontSize: tipografia.xs,
    fontWeight: '700',
    color: colores.texto,
  },
  controlesHora: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaciado.md,
  },
  bloqueTiempo: {
    alignItems: 'center',
    gap: 4,
  },
  etiquetaTiempo: {
    fontSize: 11,
    fontWeight: '600',
    color: colores.textoSecundario,
  },
  filaStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado.sm,
  },
  botonStepper: {
    width: 34,
    height: 34,
    borderRadius: bordes.sm,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valorTiempo: {
    minWidth: 32,
    textAlign: 'center',
    fontSize: tipografia.lg,
    fontWeight: '700',
    color: colores.texto,
  },
  separadorHora: {
    fontSize: tipografia.lg,
    fontWeight: '700',
    color: colores.texto,
    marginTop: 14,
  },
  filaHorariosRapidos: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: espaciado.xs,
    marginTop: 4,
  },
  chipHora: {
    paddingHorizontal: espaciado.md,
    paddingVertical: espaciado.xs,
    borderRadius: bordes.completo,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  chipHoraActiva: {
    backgroundColor: colores.primarioClaro,
    borderColor: colores.primario,
  },
  textoChipHora: {
    fontSize: tipografia.xs,
    fontWeight: '600',
    color: colores.texto,
  },
  textoChipHoraActiva: {
    color: colores.primarioTextoClaro,
    fontWeight: '700',
  },
  resumenSeleccion: {
    fontSize: tipografia.xs,
    fontWeight: '600',
    color: colores.primarioTextoClaro,
    textAlign: 'center',
  },
  textoAdvertencia: {
    fontSize: tipografia.xs,
    fontWeight: '600',
    color: colores.peligro,
    textAlign: 'center',
  },
  pieModal: {
    flexDirection: 'row',
    gap: espaciado.sm,
    paddingHorizontal: espaciado.lg,
    paddingVertical: espaciado.md,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  botonCancelar: {
    flex: 1,
    minHeight: 44,
    borderRadius: bordes.md,
    borderWidth: 1,
    borderColor: colores.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoCancelar: {
    fontSize: tipografia.sm,
    fontWeight: '700',
    color: colores.texto,
  },
  botonConfirmar: {
    flex: 1,
    minHeight: 44,
    borderRadius: bordes.md,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonConfirmarDeshabilitado: {
    opacity: 0.4,
  },
  textoConfirmar: {
    fontSize: tipografia.sm,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
});
