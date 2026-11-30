import { MongoClient } from "mongodb"
import { MONGODB_URI } from "$env/static/private";
import type { Handle, HandleServerError } from '@sveltejs/kit';

const client = new MongoClient(MONGODB_URI as string);
await client.connect();

const BOT_UA_REGEX = /bot|crawl|spider|slurp|scraper|curl|wget|python|go-http|java\/|httpclient|headless|phantom|selenium|puppeteer|playwright/i;

export const handle: Handle = (async ({ event, resolve }) => {
	const ua = event.request.headers.get('user-agent') ?? '';
	const path = event.url.pathname;

	//Block bots/scrapers on dynamic routes and API endpoints
	if (path !== '/robots.txt' && (!ua || BOT_UA_REGEX.test(ua))) {
		return new Response('Forbidden', { status: 403 });
	}

	//Block third-party websites from hotlinking /api/*
	if (path.startsWith('/api/')) {
		const origin = event.request.headers.get('origin');
		const allowedOrigins = ['https://tools.gtt.cx', 'http://localhost:5173'];
		if (origin && !allowedOrigins.includes(origin)) {
			return new Response('Forbidden', { status: 403 });
		}
	}

	event.locals.stops = client.db('GTTTools').collection('stops');
	event.locals.routes = client.db('GTTTools').collection('routes');
	event.locals.trips = client.db('GTTTools').collection('trips');
	event.locals.vehicles = client.db('GTTTools').collection('vehicles');

	return resolve(event);
});


export const handleError = (({ error, event }) => {
    console.error(error);
    const route = event.route.id;

    switch (route) {
        case '/api/route/[route]':
            return {
                message: 'GTT API offline',
                status: 503
            };
        case '/api/stop/[stop]':
            return {
                message: 'GTT API offline',
                status: 503
            };
        case '/api/stop-experimental/[stop]':
            return {
                message: 'GTT API offline',
                status: 503
            };
        default:
            return {
                message: 'Internal server error',
                status: 500
            };

    }

}) satisfies HandleServerError;