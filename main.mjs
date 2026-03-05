import { unstable_v2_createSession as createSession } from "@anthropic-ai/claude-agent-sdk";

await using session = createSession({
  model: "claude-opus-4-6",
  permissionMode: "bypassPermissions",
});

const { path } = await ai("Get the current working directory", {
  path: {
    description: "The absolute path of the current working directory",
    example: "/path/to/directory",
  },
});

console.log(path);

/**
 *
 * @param {string} prompt
 * @param {Record<string, { description: string; example: string; }> | undefined} object
 */
async function ai(prompt, object) {
  const input = prompt + getSchemaPrompt(object);
  await session.send(input);
  const result = await getResult(session);
  if (object) {
    return getParsedObject(result, object);
  }
  return result;
}

/**
 *
 * @param {string} result
 * @param {Record<string, { description: string; example: string; }>} object
 */
function getParsedObject(result, object) {
  return Object.fromEntries(
    Object.entries(object).map(([key]) => {
      const regex = new RegExp(`<${key}>(.*)</${key}>`);
      const value = regex.exec(result)[1];
      return [key, value];
    }),
  );
}

/**
 *
 * @param {Record<string, { description: string; example: string; }>} object
 */
function getSchemaPrompt(object) {
  if (!object) {
    return "";
  }

  const schema = Object.entries(object)
    .map(([key, { description, example }]) => {
      return `Return [${description}] in the format: <${key}>${example}</${key}>`;
    })
    .join("\n");

  return "\nSCHEMA:\n" + schema;
}

/**
 *
 * @param {import("@anthropic-ai/claude-agent-sdk").SDKSession} session
 */
async function getResult(session) {
  for await (const sdkMessage of session.stream()) {
    if (sdkMessage.type === "result") {
      return sdkMessage.result;
    }
  }
}
