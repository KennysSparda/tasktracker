require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI in .env");
  process.exit(1);
}

const KANBAN_STATES = ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"];

// ---- Schemas ----
const SectorSchema = new mongoose.Schema(
  { name: String, slug: String },
  { timestamps: true },
);
const StatusSchema = new mongoose.Schema(
  {
    name: String,
    sector_id: mongoose.Schema.Types.ObjectId,
    kanban_state: { type: String, enum: KANBAN_STATES },
    color: String,
    order: Number,
  },
  { timestamps: true },
);
const HistoryEntrySchema = new mongoose.Schema(
  {
    status: String,
    kanban_state: { type: String, enum: KANBAN_STATES },
    moved_at: Date,
    operator_name: String,
  },
  { _id: false },
);
const TaskSchema = new mongoose.Schema({
  title: String,
  description: String,
  sector_id: mongoose.Schema.Types.ObjectId,
  current_status: String,
  current_kanban_state: { type: String, enum: KANBAN_STATES },
  custom_fields: mongoose.Schema.Types.Mixed,
  created_at: Date,
  completed_at: Date,
  history: [HistoryEntrySchema],
});

const Sector = mongoose.model("Sector", SectorSchema);
const Status = mongoose.model("Status", StatusSchema);
const Task = mongoose.model("Task", TaskSchema);

function parseBRDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.trim().split("/");
  if (parts.length !== 3) return null;
  let [day, month, year] = parts;
  if (year.length === 2) year = `20${year}`;
  const date = new Date(
    `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T12:00:00.000Z`,
  );
  return isNaN(date.getTime()) ? null : date;
}

async function fixAndImport() {
  console.log("Conectando ao MongoDB...");
  await mongoose.connect(MONGODB_URI);

  // 1. LIMPEZA DO SETOR ERRADO
  console.log("Procurando o setor 'Atendimento' para limpar a sujeira...");
  const badSector = await Sector.findOne({ slug: "atendimento" });
  if (badSector) {
    await Status.deleteMany({ sector_id: badSector._id });
    await Task.deleteMany({ sector_id: badSector._id });
    await Sector.deleteOne({ _id: badSector._id });
    console.log("✅ Setor 'Atendimento' e seus lixos removidos com sucesso!");
  }

  // 2. BUSCAR O SETOR CORRETO
  const targetSector = await Sector.findOne({ slug: "gest-o-de-sites" });
  if (!targetSector) {
    console.error(
      "❌ Setor 'Gestão de Sites' não encontrado no banco. Verifique se o slug mudou.",
    );
    process.exit(1);
  }
  console.log(`✅ Setor alvo encontrado: ${targetSector.name}`);

  // Mapeamento forçado dos seus status e kanban states (para ignorar lixo do CSV).
  // Note: BLOCKED não é mais terminal — PAUSADO/FALTA DADOS ficam "em aberto"
  // (sem completed_at) até serem de fato movidos para DONE.
  const allowedStatuses = {
    CARD: "IN_PROGRESS",
    PRÉVIA: "DONE",
    "FALTA DADOS": "BLOCKED",
    PAUSADO: "BLOCKED",
    PUBLICAÇÃO: "IN_PROGRESS",
    FINALIZADO: "DONE",
    OUTROS: "IN_PROGRESS", // Fallback para lixo
  };

  const DEFAULT_COLORS = {
    TODO: "#94a3b8",
    IN_PROGRESS: "#2563eb",
    BLOCKED: "#dc2626",
    DONE: "#16a34a",
  };

  // Garante que esses status existem no setor correto
  const statusDocsMap = {};
  let orderCounter = 0;
  for (const [sName, sKanban] of Object.entries(allowedStatuses)) {
    let sDoc = await Status.findOne({
      name: sName,
      sector_id: targetSector._id,
    });
    if (!sDoc) {
      orderCounter += 10;
      sDoc = await Status.create({
        name: sName,
        sector_id: targetSector._id,
        kanban_state: sKanban,
        color: DEFAULT_COLORS[sKanban],
        order: orderCounter,
      });
    }
    statusDocsMap[sName] = sDoc;
  }

  // 3. LEITURA DO CSV
  const csvPath = path.join(process.cwd(), "data.csv");
  if (!fs.existsSync(csvPath)) {
    console.error("❌ Arquivo data.csv não encontrado na raiz!");
    process.exit(1);
  }

  const fileContent = fs.readFileSync(csvPath, "utf-8");
  const lines = fileContent.split(/\r?\n/).filter((line) => line.trim() !== "");

  console.log("Importando tarefas do CSV...");
  const tasksToInsert = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(";");
    if (cols.length < 4) continue;

    const dataCriacao = parseBRDate(cols[0]);
    const id = cols[1]?.trim();
    const nomeCliente = cols[2]?.trim();

    let rawStatus = cols[3]?.trim().toUpperCase();
    if (!allowedStatuses[rawStatus]) {
      console.warn(
        `⚠️ Linha ${i}: Status inválido "${rawStatus}" convertido para "OUTROS".`,
      );
      rawStatus = "OUTROS";
    }

    const dtUltimaInteracao = parseBRDate(cols[4]);
    const semanasUltInteracao = parseInt(cols[5]?.trim(), 10) || 0;
    const idadeMeses = parseInt(cols[6]?.trim(), 10) || 0;

    const statusObj = statusDocsMap[rawStatus];
    const isDone = statusObj.kanban_state === "DONE";

    const history = [];
    if (dataCriacao) {
      history.push({
        status: "CARD", // Sempre entra como CARD inicialmente
        kanban_state: "IN_PROGRESS",
        moved_at: dataCriacao,
        operator_name: "Sistema (CSV)",
      });
    }
    if (dtUltimaInteracao) {
      history.push({
        status: statusObj.name,
        kanban_state: statusObj.kanban_state,
        moved_at: dtUltimaInteracao,
        operator_name: "Sistema (CSV)",
      });
    }

    tasksToInsert.push({
      title: `${nomeCliente} (#${id})`,
      description: `Importado do CSV.`,
      sector_id: targetSector._id,
      current_status: statusObj.name,
      current_kanban_state: statusObj.kanban_state,
      custom_fields: {
        id_original: id,
        semanas_desde_ult_interacao: semanasUltInteracao,
        idade_em_meses: idadeMeses,
      },
      created_at: dataCriacao || new Date(),
      completed_at: isDone ? dtUltimaInteracao : null,
      history,
    });
  }

  if (tasksToInsert.length > 0) {
    await Task.insertMany(tasksToInsert);
    console.log(
      `🎉 Sucesso: ${tasksToInsert.length} registros inseridos no setor Gestão de Sites!`,
    );
  }

  await mongoose.disconnect();
}

fixAndImport().catch((err) => {
  console.error("Erro na importação:", err);
  process.exit(1);
});
