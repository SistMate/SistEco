import { Hono } from "hono";
import { resolverRutas } from "./rutas/resolver.rutas.js";
const app = new Hono();
app.route("/api/v1", resolverRutas);

export default app;