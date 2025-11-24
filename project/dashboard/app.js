// dashboard/app.js (module)
import Chart from "https://cdn.jsdelivr.net/npm/chart.js";

const refreshBtn = document.getElementById("refresh");
const printBtn = document.getElementById("print");
const rowsEl = document.getElementById("rows");
const totalEl = document.getElementById("totalAmount");
const ctx = document.getElementById("chart").getContext("2d");

let chart;

async function render() {
  const receipts = await window.fetchReceipts();
  // Flatten items to compute totals per category and overall
  let total = 0;
  const perCategory = {};
  const tableRows = [];

  for (const r of receipts) {
    const date = new Date(r.date).toLocaleString();
    if (Array.isArray(r.items)) {
      r.items.forEach(it => {
        const subtotal = Number(it.subtotal || (it.qty || 1) * (it.unit_price || it.price || 0));
        total += subtotal;
        perCategory[it.category || "other"] = (perCategory[it.category || "other"] || 0) + subtotal;
        tableRows.push({ date, name: it.name, category: it.category || "other", subtotal });
      });
    } else {
      // fallback if no items array
      total += Number(r.total || 0);
      tableRows.push({ date, name: "—", category: "—", subtotal: r.total || 0 });
    }
  }

  totalEl.textContent = `Rp ${total.toLocaleString("id-ID")}`;

  // populate table
  rowsEl.innerHTML = tableRows.map(row => `
    <tr>
      <td>${row.date}</td>
      <td>${row.name}</td>
      <td>${row.category}</td>
      <td>Rp ${Number(row.subtotal).toLocaleString("id-ID")}</td>
      <td><button data-action="edit">Edit</button></td>
    </tr>
  `).join("");

  // chart
  const labels = Object.keys(perCategory);
  const data = Object.values(perCategory);
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: "doughnut",
    data: { labels, datasets: [{ data }] },
    options: { plugins: { legend: { position: "bottom" } } }
  });
}

refreshBtn.addEventListener("click", render);
printBtn.addEventListener("click", () => window.print());

render();
