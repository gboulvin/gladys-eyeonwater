# EyeOnWater

Contadores de agua EyeOnWater (Badger Meter): lectura y consumo de agua en Gladys.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **EyeOnWater** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** e indique: el portal (eyeonwater.com para Estados Unidos, eyeonwater.ca para Canadá), el correo y la contraseña de su cuenta EyeOnWater, y el intervalo de actualización (los contadores informan cada hora aproximadamente). Guarde y pulse **Probar la conexión**.

## Uso

Abra **Dispositivos** y luego **Buscar**: cada contador de agua de su cuenta se ofrece como dispositivo con su lectura en metros cúbicos (otras unidades, como galones o pies cúbicos, se convierten). Añádalo a un panel o consulte el historial.

## Escenas y paneles

- **Disparadores**: _Lectura del contador cambiada_ (variables: lectura y volumen usado desde la última lectura) y _EyeOnWater inaccesible_ (acceso rechazado o error del servicio).
- **Acción**: _Actualizar las lecturas de agua_ lee los contadores ahora (salidas: número de contadores, primera lectura).
- **Widget**: _Contadores de agua_ muestra las lecturas, el estado de la conexión y un botón de actualización.

## Notas

EyeOnWater no tiene API pública: como la integración de Home Assistant, esta inicia sesión en el portal de clientes. Necesita la nube y solo funciona con compañías que usan EyeOnWater (Estados Unidos y Canadá). Gladys guarda la contraseña como secreto y nunca se registra.

## Ayuda

Preguntas y errores: [issues de GitHub](https://github.com/gboulvin/gladys-eyeonwater/issues).
