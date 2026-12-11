import { Hono } from "hono";
import { interpretarRutas } from "./rutas/interpretar.rutas";
import { practicaRutas } from "./rutas/practica.rutas";
import { resolverRutas } from "./rutas/resolver.rutas";
const app = new Hono();
app.route("/api/v1", resolverRutas);
app.route("/api/v1", interpretarRutas);
app.route("/api/v1", practicaRutas);

export default app;