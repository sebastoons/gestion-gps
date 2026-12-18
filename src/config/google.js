// ID de cliente OAuth de Google (tipo "Aplicación web") creado en
// console.cloud.google.com, con la Google Calendar API habilitada y el
// dominio de la app (Netlify) en "Orígenes de JavaScript autorizados".
// Es un dato público (no es una contraseña). Mientras esté vacío, el botón
// de Google Calendar abre el formulario de evento para crearlo a mano.
export const GOOGLE_CLIENT_ID = process.env.REACT_APP_DEMO === 'true' ? '' : '262397653248-mdb3o4ag0d7d7v2n9j4abpo4epred7oc.apps.googleusercontent.com';
