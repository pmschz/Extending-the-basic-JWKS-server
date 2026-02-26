// src/server.js
import { app } from './app.js';

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`JWKS server listening on http://localhost:${PORT}`);
});
