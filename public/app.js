const requestedId = new URLSearchParams(location.search).get("id") ?? "";
const content = document.getElementById("content");
const money = n => "$" + n.toFixed(2);

document.getElementById("url-hint").textContent = "/account?id=" + requestedId;
document.getElementById("signout").onclick = async () => {
  await fetch("/api/logout", { method: "POST" });
  location.href = "/";
};

function showMessage(title, text) {
  content.innerHTML = `<div class="empty"><h1>${title}</h1><p>${text}</p></div>`;
}

fetch("/api/account?id=" + encodeURIComponent(requestedId))
  .then(async r => ({ status: r.status, body: await r.json() }))
  .then(({ status, body }) => {
    if (status === 401) return (location.href = "/");
    if (status === 403) {
      return showMessage("Access denied", body.error);
    }
    if (status === 404) return showMessage("No account found", `There’s no customer with ID “${requestedId}”. Try another ID.`);

    const { customer, viewer } = body;
    document.getElementById("signed-in").textContent = "Signed in as " + viewer.name;

    content.innerHTML = `
      <div class="hero">
        <div><h1>${customer.name}</h1><p>Customer #${customer.id}</p></div>
      </div>
      <div class="grid">
        <section class="card">
          <h2>Balance</h2>
          <div class="balance">${money(customer.balance)}</div>
          <p style="color:var(--muted);margin:4px 0 0">${customer.plan} plan</p>
        </section>
        <section class="card">
          <h2>Contact details</h2>
          <dl>
            <dt>Email</dt><dd>${customer.email}</dd>
            <dt>Phone</dt><dd>${customer.phone}</dd>
            <dt>Address</dt><dd>${customer.address}</dd>
            <dt>Payment</dt><dd>${customer.card}</dd>
          </dl>
        </section>
        <section class="card wide">
          <h2>Recent invoices</h2>
          <table>
            <thead><tr><th>Date</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              ${customer.invoices.map(i => `<tr><td>${i.date}</td><td>${money(i.amount)}</td><td><span class="status ${i.status}">${i.status}</span></td></tr>`).join("")}
            </tbody>
          </table>
        </section>
      </div>`;
  });
