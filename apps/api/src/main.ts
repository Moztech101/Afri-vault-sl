import { NestFactory } from '@nestjs/core';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';

// A tiny in-memory speed limit for sign-in style routes (per visitor address).
// It slows down password guessing and form spam without any extra packages.
function rateLimiter() {
  const hits = new Map<string, { n: number; reset: number }>();
  const LIMITS: [RegExp, number][] = [
    [/^\/(auth\/login|farmers\/login|agents\/login|buyer-accounts\/login|review\/(farmer|buyer)\/session)$/, 10], // per minute
    [/^\/(buyer-accounts\/register|marketplace\/guest-orders|leads)$/, 15],
  ];
  setInterval(() => {
    const now = Date.now();
    hits.forEach((v, k) => {
      if (v.reset < now) hits.delete(k);
    });
  }, 60000).unref();

  return (req: any, res: any, next: any) => {
    if (req.method !== 'POST') return next();
    const path = String(req.path || '').replace(/\/$/, '');
    const rule = LIMITS.find(([re]) => re.test(path));
    if (!rule) return next();
    const key = `${req.ip}|${path}`;
    const now = Date.now();
    const h = hits.get(key);
    if (!h || h.reset < now) {
      hits.set(key, { n: 1, reset: now + 60000 });
      return next();
    }
    h.n += 1;
    if (h.n > rule[1]) {
      res.setHeader('Retry-After', '60');
      return res.status(429).json({ statusCode: 429, message: 'Too many attempts. Please wait a minute and try again.' });
    }
    return next();
  };
}

function securityHeaders(req: any, res: any, next: any) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  next();
}

async function bootstrap() {
  // bodyParser is turned off so we can set our own, larger limit (for farmer photos)
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const server: any = app.getHttpAdapter().getInstance();
  server.disable('x-powered-by'); // do not advertise the framework
  server.set('trust proxy', 1); // Render sits in front: use the visitor's real address

  app.use(securityHeaders);
  app.use(rateLimiter());
  app.use(json({ limit: '5mb' }));
  app.use(urlencoded({ limit: '5mb', extended: true }));

  // Set CORS_ORIGINS in Render to your site address(es), comma separated, e.g. https://afri-vault-sl.vercel.app
  // While it is not set, every website may call the API (the old behaviour) so nothing breaks.
  const allowed = String(process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter((s) => s);
  app.enableCors({
    origin: allowed.length ? allowed : true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    allowedHeaders: 'Content-Type,Authorization,x-admin-id,x-agent-id',
    credentials: false,
    maxAge: 600,
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`API running on port ${port}`);
}
bootstrap();
