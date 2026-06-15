export const GET = async ({ fetch, params }: { fetch: any, params: any }) => {
    const { userID } = params;

    // Define the internal endpoints to fetch data from
    // We pass the userID as a query parameter to ensure the endpoints know which user's data to return
    const endpoints = [
        `/admin/api/entwicklungsgespraech-reminder?userID=${userID}`,
        `/admin/api/nachtermin?userID=${userID}`,
        `/admin/api/projekte-reminder?userID=${userID}`
    ];

    let eventsIcs: string[] = [];

    // Fetch data from all endpoints concurrently
    const responses = await Promise.allSettled(
        endpoints.map(endpoint => fetch(endpoint).catch((err: any) => {
            console.error(`Fetch error for ${endpoint}:`, err);
            return null;
        }))
    );

    for (const result of responses) {
        if (result.status === 'fulfilled' && result.value && result.value.ok) {
            const res = result.value;
            const contentType = res.headers.get('content-type') || '';

            if (contentType.includes('text/calendar')) {
                // If it's already an ICS file, extract the VEVENT blocks
                const text = await res.text();
                const matches = text.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g);
                if (matches) {
                    eventsIcs.push(...matches);
                }
            } else {
                // Assume JSON response
                try {
                    const data = await res.json();
                    let eventsList = [];

                    if (Array.isArray(data)) {
                        eventsList = data;
                    } else if (data && typeof data === 'object') {
                        // Find the first array property in case data is wrapped
                        const potentialArray = Object.values(data).find(Array.isArray);
                        if (potentialArray) {
                            eventsList = potentialArray;
                        } else {
                            eventsList = [data];
                        }
                    }

                    for (const event of eventsList) {
                        if (!event) continue;
                        let block = "BEGIN:VEVENT\r\n";

                        const uid = event.id || event.uid || Math.random().toString(36).substring(2);
                        block += `UID:${uid}\r\n`;

                        const dtstamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
                        block += `DTSTAMP:${dtstamp}\r\n`;

                        // Try to find a start date
                        const startDate = event.start || event.date || event.startDate || event.start_date || event.termin || event.date_start;
                        if (startDate) {
                            const d = new Date(startDate);
                            if (!isNaN(d.getTime())) {
                                block += `DTSTART:${d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'}\r\n`;
                            }
                        }

                        // Try to find an end date
                        const endDate = event.end || event.endDate || event.end_date || event.date_end;
                        if (endDate) {
                            const d = new Date(endDate);
                            if (!isNaN(d.getTime())) {
                                block += `DTEND:${d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'}\r\n`;
                            }
                        }

                        // Summary
                        const summary = event.title || event.summary || event.name || event.subject || event.thema || "Event";
                        block += `SUMMARY:${escapeIcsText(String(summary))}\r\n`;

                        // Description
                        const description = event.description || event.notes || event.details || event.beschreibung;
                        if (description) {
                             block += `DESCRIPTION:${escapeIcsText(String(description))}\r\n`;
                        }

                        block += "END:VEVENT";
                        eventsIcs.push(block);
                    }
                } catch (e) {
                    console.error('Failed to parse response:', e);
                }
            }
        }
    }

    let icsContent = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Calendar//SvelteKit//DE\r\nCALSCALE:GREGORIAN\r\n";
    if (eventsIcs.length > 0) {
        icsContent += eventsIcs.join("\r\n") + "\r\n";
    }
    icsContent += "END:VCALENDAR\r\n";

    return new Response(icsContent, {
        headers: {
            'Content-Type': 'text/calendar',
            'Content-Disposition': 'attachment; filename="calendar.ics"',
            // relatively long cache time as requested: e.g. 1 hour (3600s) or 1 day (86400s)
            // Using 1 day
            'Cache-Control': 'public, max-age=86400, s-maxage=86400'
        }
    });
};

function escapeIcsText(str: string) {
    return str
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\n/g, '\\n');
}
