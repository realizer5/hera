const BASE_HEADERS = Object.freeze({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
});

const CORS_HEADERS = Object.freeze({
    vary: "Origin",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
});

let server = null;

const normalizeOrigin = (value) => value?.trim().replace(/\/+$/, "") ?? "";

const corsHeaders = (request, allowedOrigins) => {
    if (!allowedOrigins.length) {
        return {
            ...CORS_HEADERS,
            "access-control-allow-origin": "*",
        };
    }

    const origin = normalizeOrigin(request.headers.get("origin"));
    if (!origin || !allowedOrigins.includes(origin)) return { ...CORS_HEADERS };

    return {
        ...CORS_HEADERS,
        "access-control-allow-origin": origin,
    };
};

const authorized = (request, allowedOrigins, token) => {
    if (token) {
        return request.headers.get("authorization") === `Bearer ${token}`;
    }
    if (!allowedOrigins.length) return true;

    const origin = normalizeOrigin(request.headers.get("origin"));
    return Boolean(origin && allowedOrigins.includes(origin));
};

const json = (body, status = 200, headers = {}) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { ...BASE_HEADERS, ...headers },
    });

const presenceState = (client) => {
    const presence = client.user?.presence ?? client.presence ?? null;
    const activity = presence?.activities?.[0] ?? null;
    return {
        status: presence?.status ?? (client.user ? "online" : "starting"),
        activity: activity
            ? { name: activity.name, type: activity.type }
            : null,
    };
};

const snapshot = (client) => {
    const user = client.user ?? null;
    const displayName =
        user?.displayName ?? user?.globalName ?? user?.username ?? null;

    return {
        ok: true,
        generatedAt: new Date().toISOString(),
        ready: Boolean(user),
        uptimeSeconds: Math.floor(process.uptime()),
        bot: {
            name: displayName,
            avatarUrl:
                typeof user?.displayAvatarURL === "function"
                    ? user.displayAvatarURL({ size: 256 })
                    : null,
            ...presenceState(client),
        },
        guilds: client.guilds?.cache?.size ?? 0,
    };
};

const handle = (client, request, options) => {
    const { allowedOrigins, token } = options;
    const headers = corsHeaders(request, allowedOrigins);

    if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers });
    }
    if (!authorized(request, allowedOrigins, token)) {
        return json(
            {
                ok: false,
                error: token ? "Unauthorized" : "Origin not allowed",
            },
            token ? 401 : 403,
            headers,
        );
    }
    if (request.method !== "GET") {
        return json({ ok: false, error: "Method not allowed" }, 405, headers);
    }

    const { pathname } = new URL(request.url);
    if (pathname === "/api/health") {
        return json(
            {
                ok: true,
                uptimeSeconds: Math.floor(process.uptime()),
            },
            200,
            headers,
        );
    }
    if (pathname === "/api/status") {
        return json(snapshot(client), 200, headers);
    }
    return json({ ok: false, error: "Not found" }, 404, headers);
};

/** Small read-only HTTP surface, hosted by the same Bun process as the bot. */
export function startStatusApi(client, options) {
    const settings =
        typeof options === "number"
            ? { port: options }
            : (options ?? {});
    const port = settings.port ?? 3000;
    const allowedOrigins = Array.isArray(settings.allowedOrigins)
        ? settings.allowedOrigins.map(normalizeOrigin).filter(Boolean)
        : [];
    const token = settings.statusApiToken || null;

    try {
        server = Bun.serve({
            port,
            hostname: "0.0.0.0",
            fetch: (request) =>
                handle(client, request, { allowedOrigins, token }),
        });
        const mode = token
            ? "token required"
            : allowedOrigins.length
                ? `origins: ${allowedOrigins.join(", ")}`
                : "public";
        console.log(`[api] status endpoints on port ${port} (${mode})`);
        return server;
    }
    catch (error) {
        console.error("[api] status API could not start:", error.message);
        return null;
    }
}

export function stopStatusApi() {
    if (!server) return;
    server.stop(true);
    server = null;
}
