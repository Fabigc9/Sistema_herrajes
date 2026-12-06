# README.md

Proyecto de gestión de inventario y Business Intelligence desarrollado para Herrajes González.

## Autora
* Fabiola González Cisneros
* Carrera: Ing. en redes inteligentes y ciberseguridad 
* Institución: Universidad Tecnológica de la Sierra Hidalguense (UTSH)
* Ubicación: Zacualtipán, Hidalgo
* Fecha: Diciembre 2026

## Descripción del Proyecto
Sistema web en la nube diseñado para centralizar el catálogo de 390 SKUs, automatizar el cálculo financiero de precios en mostrador y agilizar la emisión de cotizaciones comerciales bajo una arquitectura de red segura.

## Tecnologías Utilizadas
* Frontend: HTML5 y Tailwind CSS
* Backend: Node.js con Express
* Procesamiento 24/7: PM2 Process Manager
* Base de Datos: Aiven for MySQL con conexión cifrada SSL
* Seguridad de Red: Tailscale VPN bajo arquitectura Zero-Trust

## Indicadores y Métricas Clave
* Volumen de inventario: 390 SKUs auditados (6,089 unidades)
* Valuación total: $1,890,945.86 MXN
* Margen comercial promedio: 23.8 %
* Tiempo de cotización: Menos de 1 minuto por presupuesto
* Disponibilidad operativa: 99 % de uptime

## Seguridad y Arquitectura
* Acceso restringido mediante red privada virtual con túnel cifrado WireGuard.
* Servidor alojado en la nube con persistencia continua y sin exposición de puertos públicos.

## Motor Financiero
Cálculo automático de precios de venta por medio de la parametrización de costos, descuentos de proveedor, IVA del 16 %, factor de corte y margen de utilidad.

## Referencias
* Amazon Web Services. (2026). Amazon EC2 documentation. AWS.
* Sommerville, I. (2016). Software engineering (10th ed.). Pearson.
* Tailscale Inc. (2026). Zero-trust WireGuard mesh networking. Tailscale.
