# utopic-pilot-service

The smallest deployable service inside the Utopic workload contract: plain JavaScript on Node, no dependencies, no build
step. Utopic's pilot uses it for its first live deploy, and the build bot extends it with small changes.

    npm test     # node --test, Node 22.18 or newer
    npm start    # node .  (PORT defaults to 8080)

## Routes

- `GET /healthz` returns 200 with the plain text `ok` (the deploy health path).
- `GET /` returns a JSON greeting naming the service (`service` and `message` fields).
- `GET /greet?name=Ada` returns `{"greeting":"Hello, Ada!"}`; with no name it returns `Hello, world!`.
- `GET /secret-check` returns JSON `{"present":true|false}`, reporting only whether the secret file is present and readable, never its contents.

It listens on `0.0.0.0:$PORT` and shuts down cleanly on SIGTERM.
