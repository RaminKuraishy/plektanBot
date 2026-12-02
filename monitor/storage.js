// Хранилище состояния: что мы уже видели.
// Локально — JSON-файл. На AWS — DynamoDB (SDK v3 уже есть в рантайме nodejs18.x).
import fs from "node:fs";

export class FileStorage {
  constructor(path = "monitor-state.json") {
    this.path = path;
  }
  async load(source) {
    try {
      const all = JSON.parse(fs.readFileSync(this.path, "utf8"));
      return all[source] ?? null; // null = источник ещё не запоминали
    } catch {
      return null;
    }
  }
  async save(source, data) {
    let all = {};
    try {
      all = JSON.parse(fs.readFileSync(this.path, "utf8"));
    } catch {
      /* первый запуск */
    }
    all[source] = data;
    fs.writeFileSync(this.path, JSON.stringify(all, null, 2));
  }
}

export class DynamoStorage {
  constructor(table) {
    this.table = table;
    this.clientPromise = null;
  }
  async client() {
    if (!this.clientPromise) {
      this.clientPromise = (async () => {
        const { DynamoDBClient } = await import("@aws-sdk/client-dynamodb");
        const { DynamoDBDocumentClient, GetCommand, PutCommand } = await import(
          "@aws-sdk/lib-dynamodb"
        );
        return {
          doc: DynamoDBDocumentClient.from(new DynamoDBClient({})),
          GetCommand,
          PutCommand,
        };
      })();
    }
    return this.clientPromise;
  }
  async load(source) {
    const { doc, GetCommand } = await this.client();
    const r = await doc.send(
      new GetCommand({ TableName: this.table, Key: { source } }),
    );
    return r.Item ? JSON.parse(r.Item.data) : null;
  }
  async save(source, data) {
    const { doc, PutCommand } = await this.client();
    await doc.send(
      new PutCommand({
        TableName: this.table,
        Item: { source, data: JSON.stringify(data) },
      }),
    );
  }
}
