import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BotonPrimario } from '@/components/BotonPrimario';
import { BurbujaMensaje } from '@/components/BurbujaMensaje';
import { EntradaChat } from '@/components/EntradaChat';
import { EstadoCarga } from '@/components/EstadoCarga';
import { EstadoError } from '@/components/EstadoError';
import { InsigniaEstado } from '@/components/InsigniaEstado';
import { PastillaDiasFaltantes } from '@/components/PastillaDiasFaltantes';
import { useSesion } from '@/context/SesionContext';
import {
  useCancelarCompra,
  useCompra,
  useEnviarMensaje,
  useMarcarCompraUtilizada,
  useMensajesCompra,
  usePagarCompra,
} from '@/hooks/useCompras';
import { CONFIG_ESTADO_COMPRA } from '@/lib/estadoCompra';
import {
  formatearFechaCompleta,
  formatearMoneda,
  obtenerNombreCompleto,
} from '@/lib/formato';
import { bordes, colores, espaciado, sombras, tipografia } from '@/tema';

export default function PantallaDetalleCompra() {
  const { id } = useLocalSearchParams();
  const enrutador = useRouter();
  const { usuario, usuarioId } = useSesion();
  const [pantallaEnfocada, setPantallaEnfocada] = useState(true);
  const [errorChat, setErrorChat] = useState('');

  useFocusEffect(
    React.useCallback(() => {
      setPantallaEnfocada(true);
      return () => setPantallaEnfocada(false);
    }, [])
  );

  const consultaCompra = useCompra(id);
  const consultaMensajes = useMensajesCompra(id, pantallaEnfocada);
  const mutacionEnviarMensaje = useEnviarMensaje(id);
  const mutacionPagar = usePagarCompra();
  const mutacionCancelar = useCancelarCompra();
  const mutacionMarcarUtilizada = useMarcarCompraUtilizada();

  if (consultaCompra.isLoading) {
    return <EstadoCarga mensaje="Cargando detalle de la compra..." />;
  }

  if (consultaCompra.isError || !consultaCompra.data) {
    return (
      <EstadoError
        mensaje={
          consultaCompra.error instanceof Error
            ? consultaCompra.error.message
            : 'No encontramos la compra solicitada'
        }
        alReintentar={() => void consultaCompra.refetch()}
      />
    );
  }

  const compra = consultaCompra.data;
  const mensajes = consultaMensajes.data || compra.mensajes || [];
  const organizadorId = compra.evento?.organizador?.id;
  const esComprador = Boolean(usuarioId && compra.comprador?.id === usuarioId);
  const esOrganizador = Boolean(usuarioId && organizadorId === usuarioId);
  const esParticipante = esComprador || esOrganizador;

  const manejarEnviarMensajeInline = async (texto) => {
    if (!usuario) return;
    setErrorChat('');
    try {
      await mutacionEnviarMensaje.mutateAsync({
        usuario,
        mensaje: texto,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo enviar el mensaje';
      setErrorChat(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('No se pudo enviar el mensaje', msg);
      }
    }
  };

  const manejarPago = async () => {
    try {
      await mutacionPagar.mutateAsync({
        compraId: compra.id,
        usuarioId,
      });
      Alert.alert(
        '¡Pago confirmado!',
        'Tu compra pasó a estado Confirmada. Ya tenés tus entradas listas para el evento.'
      );
    } catch (err) {
      Alert.alert(
        'No se pudo procesar el pago',
        err instanceof Error ? err.message : 'Error inesperado'
      );
    }
  };

  const manejarConfirmarCancelacion = () => {
    const estaConfirmada = compra.estado === 'CONFIRMADA';
    const explicacion = estaConfirmada
      ? 'Como la compra ya estaba abonada, pasará a estado Reembolsada y se devolverán las entradas al cupo disponible.'
      : 'La reserva pasará a estado Cancelada sin cargo y se liberará el cupo reservado.';

    Alert.alert('¿Cancelar esta compra?', explicacion, [
      { text: 'No, conservar', style: 'cancel' },
      {
        text: estaConfirmada
          ? 'Sí, cancelar y reembolsar'
          : 'Sí, cancelar reserva',
        style: 'destructive',
        onPress: async () => {
          try {
            await mutacionCancelar.mutateAsync({
              compraId: compra.id,
              usuarioId,
            });
          } catch (err) {
            Alert.alert(
              'No se pudo cancelar',
              err instanceof Error ? err.message : 'Error inesperado'
            );
          }
        },
      },
    ]);
  };

  const manejarMarcarComoUtilizada = async () => {
    try {
      await mutacionMarcarUtilizada.mutateAsync({
        compraId: compra.id,
        usuarioId,
      });
      Alert.alert(
        'Entrada registrada',
        'La compra fue marcada como Utilizada. El comprador ya puede calificar el evento.'
      );
    } catch (err) {
      Alert.alert(
        'No se pudo actualizar',
        err instanceof Error ? err.message : 'Error inesperado'
      );
    }
  };

  const ultimosMensajes = mensajes.slice(-5);
  const hayAcciones =
    (esComprador && compra.estado === 'PENDIENTE') ||
    (esOrganizador && compra.estado === 'CONFIRMADA') ||
    (esComprador && compra.puedeSerReseniada) ||
    Boolean(compra.yaFueReseniada) ||
    (compra.puedeCancelarse && esParticipante);

  return (
    <KeyboardAvoidingView
      style={estilos.pantalla}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        style={estilos.pantalla}
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={estilos.tarjeta}>
          <View style={estilos.filaEstado}>
            <InsigniaEstado estado={compra.estado} />
            {compra.estado === 'CONFIRMADA' ? (
              <PastillaDiasFaltantes
                fechaEvento={compra.evento?.fecha}
                diasDesdeBackend={compra.diasFaltantesParaEvento}
              />
            ) : null}
          </View>

          <Pressable
            onPress={() =>
              compra.evento?.id && enrutador.push(`/evento/${compra.evento.id}`)
            }
            accessibilityRole="button"
            accessibilityLabel={`Ir al evento ${compra.evento?.nombre}`}
          >
            <Text style={estilos.tituloEvento}>{compra.evento?.nombre}</Text>
          </Pressable>
          <Text style={estilos.fechaEvento}>
            {formatearFechaCompleta(compra.evento?.fecha)}
          </Text>

          <View style={estilos.divisor} />

          <View style={estilos.filaDetalle}>
            <Text style={estilos.etiquetaDetalle}>Comprador</Text>
            <Text style={estilos.valorDetalle}>
              {obtenerNombreCompleto(compra.comprador)}
            </Text>
          </View>
          <View style={estilos.filaDetalle}>
            <Text style={estilos.etiquetaDetalle}>Tipo de entrada</Text>
            <Text style={estilos.valorDetalle}>{compra.tipoEntrada?.nombre}</Text>
          </View>
          <View style={estilos.filaDetalle}>
            <Text style={estilos.etiquetaDetalle}>Cantidad</Text>
            <Text style={estilos.valorDetalle}>{compra.cantidad}</Text>
          </View>
          <View style={[estilos.filaDetalle, estilos.filaTotal]}>
            <Text style={estilos.etiquetaTotal}>Total</Text>
            <Text style={estilos.valorTotal}>{formatearMoneda(compra.total)}</Text>
          </View>
        </View>

        {hayAcciones ? (
          <View style={estilos.tarjeta}>
            <Text style={estilos.tituloSeccion}>Acciones disponibles</Text>

            {esComprador && compra.estado === 'PENDIENTE' ? (
              <BotonPrimario
                etiqueta={`Pagar ahora · ${formatearMoneda(compra.total)}`}
                cargando={mutacionPagar.isPending}
                alPresionar={() => void manejarPago()}
              />
            ) : null}

            {esOrganizador && compra.estado === 'CONFIRMADA' ? (
              <BotonPrimario
                etiqueta="Marcar entrada como utilizada (Check-in)"
                cargando={mutacionMarcarUtilizada.isPending}
                alPresionar={() => void manejarMarcarComoUtilizada()}
              />
            ) : null}

            {esComprador && compra.puedeSerReseniada ? (
              <BotonPrimario
                etiqueta="Calificar evento"
                alPresionar={() => enrutador.push(`/compra/${compra.id}/resenia`)}
              />
            ) : null}

            {compra.yaFueReseniada ? (
              <View style={estilos.bannerReseniada}>
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={colores.exito}
                />
                <Text style={estilos.textoReseniada}>
                  Ya calificaste tu experiencia en este evento. ¡Gracias!
                </Text>
              </View>
            ) : null}

            {compra.puedeCancelarse && esParticipante ? (
              <BotonPrimario
                etiqueta={
                  compra.estado === 'CONFIRMADA'
                    ? 'Cancelar compra y solicitar reembolso'
                    : 'Cancelar reserva'
                }
                variante="peligro"
                cargando={mutacionCancelar.isPending}
                alPresionar={manejarConfirmarCancelacion}
              />
            ) : null}
          </View>
        ) : null}

        {/* Chat integrado dentro de la compra (disponible en cualquier estado y momento) */}
        {esParticipante ? (
          <View style={estilos.tarjetaChat}>
            <View style={estilos.cabeceraChat}>
              <View style={estilos.tituloChatConIcono}>
                <Ionicons
                  name="chatbubbles"
                  size={20}
                  color={colores.primarioTextoClaro}
                />
                <Text style={estilos.tituloSeccion}>
                  Chat de la compra ({mensajes.length})
                </Text>
              </View>
              <Pressable
                onPress={() => enrutador.push(`/compra/${compra.id}/chat`)}
                accessibilityRole="button"
                accessibilityLabel="Abrir chat en pantalla completa"
                style={estilos.botonExpandirChat}
              >
                <Text style={estilos.textoExpandirChat}>Pantalla completa</Text>
                <Ionicons
                  name="expand-outline"
                  size={15}
                  color={colores.primarioTextoClaro}
                />
              </Pressable>
            </View>

            <Text style={estilos.subtituloChat}>
              Podés enviar mensajes en cualquier momento sobre esta compra (sin importar su estado).
            </Text>

            <View style={estilos.contenedorMensajesInline}>
              {mensajes.length > 5 ? (
                <Pressable
                  onPress={() => enrutador.push(`/compra/${compra.id}/chat`)}
                  accessibilityRole="button"
                  style={estilos.enlaceVerAnteriores}
                >
                  <Text style={estilos.textoVerAnteriores}>
                    Ver {mensajes.length - 5} mensajes anteriores
                  </Text>
                </Pressable>
              ) : null}

              {ultimosMensajes.length === 0 ? (
                <View style={estilos.chatVacioInline}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={26}
                    color={colores.textoSecundario}
                  />
                  <Text style={estilos.textoChatVacio}>
                    Todavía no hay mensajes. Escribí tu consulta acá abajo.
                  </Text>
                </View>
              ) : (
                ultimosMensajes.map((msg, idx) => (
                  <BurbujaMensaje
                    key={msg.id || `msg-${idx}`}
                    mensaje={msg}
                    esPropio={Boolean(usuarioId && msg.usuario?.id === usuarioId)}
                    organizadorId={organizadorId}
                  />
                ))
              )}
            </View>

            {errorChat ? (
              <Text style={estilos.textoErrorChat}>{errorChat}</Text>
            ) : null}

            <View style={estilos.envoltorioEntradaChat}>
              <EntradaChat
                alEnviar={(texto) => void manejarEnviarMensajeInline(texto)}
                deshabilitado={mutacionEnviarMensaje.isPending}
              />
            </View>
          </View>
        ) : null}

        {compra.cambiosEstado && compra.cambiosEstado.length > 0 ? (
          <View style={estilos.tarjeta}>
            <Text style={estilos.tituloSeccion}>Historial de estados</Text>
            {compra.cambiosEstado.map((cambio, indice) => {
              const cfg =
                CONFIG_ESTADO_COMPRA[cambio.estado] ||
                CONFIG_ESTADO_COMPRA.PENDIENTE;
              return (
                <View key={cambio.id || indice} style={estilos.itemLineaTiempo}>
                  <View
                    style={[
                      estilos.puntoLineaTiempo,
                      { backgroundColor: cfg.color },
                    ]}
                  />
                  <View style={estilos.cuerpoLineaTiempo}>
                    <Text style={estilos.estadoLineaTiempo}>{cfg.etiqueta}</Text>
                    <Text style={estilos.metaLineaTiempo}>
                      {formatearFechaCompleta(cambio.fechaHora)} · por{' '}
                      {obtenerNombreCompleto(cambio.quien)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  contenido: {
    padding: espaciado.lg,
    gap: espaciado.lg,
    paddingBottom: espaciado.xxl,
  },
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: bordes.lg,
    padding: espaciado.lg,
    gap: espaciado.md,
    ...sombras.tarjeta,
  },
  tarjetaChat: {
    backgroundColor: colores.superficie,
    borderRadius: bordes.lg,
    paddingTop: espaciado.lg,
    gap: espaciado.sm,
    overflow: 'hidden',
    ...sombras.tarjeta,
  },
  cabeceraChat: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: espaciado.lg,
    gap: espaciado.sm,
  },
  tituloChatConIcono: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado.xs + 2,
    flex: 1,
  },
  botonExpandirChat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: espaciado.sm + 2,
    paddingVertical: espaciado.xs,
    borderRadius: bordes.completo,
    backgroundColor: colores.primarioClaro,
  },
  textoExpandirChat: {
    fontSize: tipografia.xs,
    fontWeight: '700',
    color: colores.primarioTextoClaro,
  },
  subtituloChat: {
    fontSize: tipografia.xs,
    color: colores.textoSecundario,
    paddingHorizontal: espaciado.lg,
    lineHeight: 18,
  },
  contenedorMensajesInline: {
    backgroundColor: colores.fondo,
    marginHorizontal: espaciado.md,
    borderRadius: bordes.md,
    paddingVertical: espaciado.sm,
    minHeight: 96,
  },
  enlaceVerAnteriores: {
    alignSelf: 'center',
    paddingVertical: espaciado.xs,
    paddingHorizontal: espaciado.md,
    marginBottom: espaciado.xs,
  },
  textoVerAnteriores: {
    fontSize: tipografia.xs,
    fontWeight: '700',
    color: colores.primarioTextoClaro,
  },
  chatVacioInline: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: espaciado.lg,
    gap: espaciado.xs,
  },
  textoChatVacio: {
    fontSize: tipografia.xs,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
  textoErrorChat: {
    fontSize: tipografia.xs,
    color: colores.peligro,
    fontWeight: '600',
    paddingHorizontal: espaciado.lg,
  },
  envoltorioEntradaChat: {
    marginTop: espaciado.xs,
  },
  filaEstado: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaciado.sm,
  },
  tituloEvento: {
    fontSize: tipografia.lg,
    fontWeight: '700',
    color: colores.primario,
  },
  fechaEvento: {
    fontSize: tipografia.xs,
    color: colores.textoSecundario,
  },
  divisor: {
    height: 1,
    backgroundColor: colores.borde,
  },
  filaDetalle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  etiquetaDetalle: {
    fontSize: tipografia.sm,
    color: colores.textoSecundario,
  },
  valorDetalle: {
    fontSize: tipografia.sm,
    fontWeight: '600',
    color: colores.texto,
  },
  filaTotal: {
    paddingTop: espaciado.sm,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  etiquetaTotal: {
    fontSize: tipografia.md,
    fontWeight: '700',
    color: colores.texto,
  },
  valorTotal: {
    fontSize: tipografia.lg,
    fontWeight: '700',
    color: colores.primario,
  },
  tituloSeccion: {
    fontSize: tipografia.md,
    fontWeight: '700',
    color: colores.texto,
  },
  bannerReseniada: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado.sm,
    backgroundColor: colores.exitoFondo,
    padding: espaciado.md,
    borderRadius: bordes.md,
  },
  textoReseniada: {
    fontSize: tipografia.xs,
    fontWeight: '600',
    color: colores.exito,
    flex: 1,
  },
  itemLineaTiempo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaciado.md,
  },
  puntoLineaTiempo: {
    width: 10,
    height: 10,
    borderRadius: bordes.completo,
    marginTop: 5,
  },
  cuerpoLineaTiempo: {
    flex: 1,
    gap: 2,
  },
  estadoLineaTiempo: {
    fontSize: tipografia.sm,
    fontWeight: '700',
    color: colores.texto,
  },
  metaLineaTiempo: {
    fontSize: tipografia.xs,
    color: colores.textoSecundario,
  },
});
