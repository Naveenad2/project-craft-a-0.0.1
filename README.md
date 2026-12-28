# Craft Aesthetic Labs

Website for Craft Aesthetic Labs, a dermatologist-led skin, hair and body clinic in Vyttila, Kochi. Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4 and three.js.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000, while you are editing
npm run build    # the finished site
npm start        # serves the finished site
```

## Before it goes live

| Setting | What it is for |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The public address, such as `https://example.com`. Used for links, the sitemap and share pictures. Set it before `npm run build`. |
| `ANTHROPIC_API_KEY` | Lets Claude answer in the chat window. Without it the chat answers from the site's own text. |

To try the Claude answers on your own computer, sign in once:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

The chat limits how often one visitor can ask, but it counts per server. Add your host's own rate limiting as well.

## Where to change things

| To change | Open |
| --- | --- |
| Phone, WhatsApp, address, doctors' names | `src/content/clinic.ts` |
| Treatments | `src/content/treatments.ts` |
| Questions and answers | `src/content/faqs.ts` |
| Articles | `src/content/journal.ts` |
| Skin map advice | `src/content/zones.ts` |
| Photographs | `src/content/photos.ts`, `src/content/full-photos.ts` |
| What the chat may say | `src/lib/assistant/` |

The people in the photographs are models. Photographers are listed at `/credits`.
