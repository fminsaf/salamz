import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const authorization = request.headers.get("Authorization");
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    return jsonResponse({ error: "A valid user session is required." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey =
    Deno.env.get("SUPABASE_ANON_KEY") ??
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(
      { error: "Account deletion is not configured on the server." },
      500
    );
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser(accessToken);

  if (userError || !user) {
    return jsonResponse({ error: "The user session is invalid or expired." }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Storage objects are not removed by Postgres foreign-key cascades.
  const postImagePaths: string[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data: posts, error: postsError } = await adminClient
      .from("community_posts")
      .select("image_path")
      .eq("author_id", user.id)
      .not("image_path", "is", null)
      .range(offset, offset + pageSize - 1);
    if (postsError) {
      return jsonResponse({ error: `Could not prepare community image cleanup: ${postsError.message}` }, 500);
    }
    postImagePaths.push(...(posts ?? []).map((post) => post.image_path as string));
    if (!posts || posts.length < pageSize) break;
  }
  for (let offset = 0; offset < postImagePaths.length; offset += 100) {
    const { error: removeError } = await adminClient.storage
      .from("community-post-images")
      .remove(postImagePaths.slice(offset, offset + 100));
    if (removeError) {
      return jsonResponse({ error: `Could not remove community post images: ${removeError.message}` }, 500);
    }
  }

  let page = 0;
  while (page < 100) {
    const { data: files, error: listError } = await adminClient.storage
      .from("avatars")
      .list(user.id, { limit: 100, offset: 0 });

    if (listError) {
      return jsonResponse(
        { error: `Could not prepare profile photo cleanup: ${listError.message}` },
        500
      );
    }
    if (!files.length) break;

    const { error: removeError } = await adminClient.storage
      .from("avatars")
      .remove(files.map((file) => `${user.id}/${file.name}`));

    if (removeError) {
      return jsonResponse(
        { error: `Could not remove profile photos: ${removeError.message}` },
        500
      );
    }
    page += 1;
  }

  if (page === 100) {
    const { data: remainingFiles, error: remainingError } =
      await adminClient.storage.from("avatars").list(user.id, { limit: 1 });
    if (remainingError) {
      return jsonResponse(
        { error: `Could not verify profile photo cleanup: ${remainingError.message}` },
        500
      );
    }
    if (remainingFiles.length) {
      return jsonResponse(
        { error: "Too many profile photos to clean up safely. Contact support." },
        500
      );
    }
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);
  if (deleteError) {
    return jsonResponse(
      { error: `Could not delete the account: ${deleteError.message}` },
      500
    );
  }

  return jsonResponse({ success: true });
});
