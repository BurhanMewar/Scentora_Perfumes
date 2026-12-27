# Perfumes

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

## API integration (NestJS + Redux Toolkit slices)

The site talks to the Scentora NestJS API (`ScentoraNestJSAPI`) using the same layering as the SPB front end:

| Layer | File(s) | Role |
|---|---|---|
| Endpoints | `constants/apiConstants.ts` | Every `/storefront/*` and `/cms/*` path |
| Gateway | `app/api/proxy/route.ts` | Server route: attaches the session token from httpOnly cookies, refreshes it once on 401 (shared between parallel requests), stores tokens on login, clears them on logout. Only forwards to `SCENTORA_API_URL` |
| Client | `utils/proxyService.ts`, `utils/apiService.ts` | Typed call per endpoint; always resolves with the API envelope |
| State | `slice/*Slice.ts`, `store/` | One slice per feature (thunks + reducers + selectors). CMS CRUD slices are built with `slice/utils/createCrudSlice.ts` |
| Types | `types/api.ts`, `types/models.ts` | Envelope + resource shapes (snake_case, ids/money as strings) |

Setup: set `SCENTORA_API_URL` (e.g. `http://localhost:5000`) in `.env`. Tokens never reach browser JavaScript.
Shoppers (`sc_access_token`) and staff (`sc_cms_access_token`) have separate sessions.

Usage in a client component:

```tsx
const dispatch = useAppDispatch();
const products = useAppSelector(selectProducts);
useEffect(() => { dispatch(fetchProducts({ category: "women", sort: "price_asc" })); }, [dispatch]);
```

Adding an endpoint: path in `apiConstants.ts` → method in `apiService.ts` → thunk in the feature slice
(`createApiThunk`) → handle it with `trackAsync` (one handler per action type; Redux Toolkit throws error #29 on duplicates).
