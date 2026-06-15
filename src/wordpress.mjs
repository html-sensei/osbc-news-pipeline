export async function createWordPressDraft(settings, payload) {
  const tagNames = payload.tag_names || [];
  const categoryName = payload.category_name;
  const postPayload = { ...payload };
  delete postPayload.tag_names;
  delete postPayload.category_name;

  if (tagNames.length > 0) {
    postPayload.tags = await Promise.all(tagNames.map((name) => ensureTerm(settings, "tags", name)));
  }
  if (categoryName) {
    postPayload.categories = [await ensureTerm(settings, "categories", categoryName)];
  }

  const response = await wpFetch(settings, "/wp/v2/posts", {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(postPayload)
  });

  const body = await response.text();
  if (!response.ok) {
    throw new Error(`WordPress draft create failed: HTTP ${response.status} ${body}`);
  }

  return JSON.parse(body);
}

export async function ensureTerm(settings, taxonomy, name) {
  const search = await wpFetch(settings, `/wp/v2/${taxonomy}?search=${encodeURIComponent(name)}&per_page=20`);
  const searchBody = await search.text();
  if (!search.ok) {
    throw new Error(`WordPress ${taxonomy} lookup failed: HTTP ${search.status} ${searchBody}`);
  }

  const existing = JSON.parse(searchBody).find((term) => term.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing.id;

  const created = await wpFetch(settings, `/wp/v2/${taxonomy}`, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify({ name })
  });
  const createdBody = await created.text();
  if (!created.ok) {
    throw new Error(`WordPress ${taxonomy} create failed: HTTP ${created.status} ${createdBody}`);
  }
  return JSON.parse(createdBody).id;
}

function wpFetch(settings, path, options = {}) {
  const { baseUrl, username, appPassword } = settings.wordpress;
  if (!baseUrl || !username || !appPassword) {
    throw new Error("Missing WordPress credentials. Set WP_BASE_URL, WP_USERNAME, and WP_APP_PASSWORD.");
  }

  const auth = Buffer.from(`${username}:${appPassword}`).toString("base64");
  const endpoint = `${baseUrl.replace(/\/$/, "")}/wp-json${path}`;
  return fetch(endpoint, {
    ...options,
    headers: {
      authorization: `Basic ${auth}`,
      accept: "application/json",
      ...(options.headers || {})
    }
  });
}
