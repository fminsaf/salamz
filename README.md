# Salamz

**Bringing neighbours closer.**

Salamz is a neighbourhood community app designed to help people connect with nearby residents, share useful information, offer help, and build stronger local communities.

## Getting started

Install dependencies:

```bash
pnpm install
```

Create a `.env.local` file with your Supabase project URL and publishable key:

```env
EXPO_PUBLIC_SUPABASE_URL=your-supabase-project-url
EXPO_PUBLIC_SUPABASE_KEY=your-supabase-publishable-key
```

You can copy `.env.example` as a starting point. Restart Expo after changing environment variables.

Start the Expo development server:

```bash
pnpm start
```

Use the Expo Go app or a development build to run Salamz on a device.

## Profile and account setup

Apply the SQL migrations in `supabase/migrations` to create the profile and
avatar and community-post image storage policies. Deploy the authenticated account-deletion function
with the Supabase CLI:

```bash
supabase link --project-ref <project-ref>
supabase db push
supabase functions deploy delete-account
```

The function uses Supabase's server-side `SUPABASE_SERVICE_ROLE_KEY`; never
place that key in the mobile app or `.env.local`.

## Project status

Salamz is under active development. Features and interfaces may change.

## License

Salamz source code is made available under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0).

You may use, modify, and distribute the software only for purposes permitted by that license. Commercial use is not permitted without separate permission from NoonFa.

The Salamz name, logo, and branding are not licensed for reuse by the software license. Third-party components remain under their respective licenses; see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
