let token = "", currentUser = null, currentView = "patients";
const $ = s => document.querySelector(s);

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.erro || "Não foi possível concluir a operação.");
  return data;
}

function sanitizarDados(form) {
  const dados = Object.fromEntries(new FormData(form));
  for (const chave in dados) {
    if (typeof dados[chave] === "string") {
      dados[chave] = dados[chave].trim();
    }
  }
  return dados;
}

async function comBloqueio(btn, fn) {
  if (btn) btn.disabled = true;
  try {
    await fn();
  } finally {
    if (btn) btn.disabled = false;
  }
}

$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  $("#loginMsg").textContent = "";
  const btn = e.target.querySelector('button[type="submit"]');
  const f = new FormData(e.target);

  await comBloqueio(btn, async () => {
    try {
      const d = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: String(f.get("email") || "").trim(),
          senha: f.get("senha")
        })
      });
      token = d.token;
      currentUser = d.usuario;
      $("#login").hidden = true;
      $("#app").hidden = false;
      $("#hello").textContent = `Olá, ${currentUser.nome}`;
      setupRole();
      await loadDashboard();
      await showView("patients");
    } catch (err) {
      $("#loginMsg").textContent = err.message;
    }
  });
});

$("#logout").onclick = () => {
  token = "";
  currentUser = null;
  $("#app").hidden = true;
  $("#login").hidden = false;
  $("#loginForm").reset();
};

function setupRole() {
  const admin = currentUser.perfil === "administrador";
  $("#usersTab").hidden = !admin;
  $("#psychologistsTab").hidden = !admin;
  $("#logsTab").hidden = !admin;
}

async function loadDashboard() {
  try {
    const d = await api("/api/dashboard");
    $("#stats").innerHTML = [
      ["Usuários", d.usuarios],
      ["Psicólogos", d.psicologos],
      ["Pacientes ativos", d.pacientesAtivos],
      ["Atendimentos pendentes", d.agendamentosPendentes]
    ].map(([l, n]) => `<div class="stat"><span>${l}</span><strong>${n}</strong></div>`).join("");
  } catch (e) {
    alert(e.message);
  }
}

document.querySelectorAll("nav button").forEach(b => b.onclick = () => showView(b.dataset.view));
$("#refresh").onclick = () => showView(currentView);

async function showView(view) {
  currentView = view;
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  $("#content").innerHTML = "Carregando...";
  $("#viewTitle").textContent = ({
    patients: "Clientes/pacientes",
    appointments: "Agenda de atendimentos",
    users: "Usuários",
    psychologists: "Psicólogos",
    logs: "Registro de ações"
  })[view];

  try {
    if (view === "psychologists") renderPsychologists(await api("/api/psychologists"));
    if (view === "patients") renderPatients(await api("/api/patients"));
    if (view === "appointments") renderAppointments(await api("/api/appointments"));
    if (view === "users") renderUsers(await api("/api/users"));
    if (view === "logs") renderLogs(await api("/api/audit-logs"));
  } catch (e) {
    $("#content").innerHTML = `<p class="msg">${esc(e.message)}</p>`;
  }
}

function table(headers, rows) {
  if (!rows.length) {
    return '<div class="empty">Nenhum registro encontrado.</div>';
  }

  return `<table>
    <thead>
      <tr>${headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr>
    </thead>
    <tbody>
      ${rows.map(r => `<tr>${r.map(v => {
        if (v && typeof v === "object" && v.html === true) {
          return `<td>${v.value}</td>`;
        }
        return `<td>${esc(v ?? "—")}</td>`;
      }).join("")}</tr>`).join("")}
    </tbody>
  </table>`;
}

function esc(v) {
  return String(v).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function renderPatients(rows) {
  $("#content").innerHTML = `
    <form id="patientForm" class="form-grid">
      <label>
        Nome
        <input name="nome" maxlength="120" required>
      </label>

      <label>
        E-mail
        <input name="email" type="email" maxlength="160">
      </label>

      <label>
        Telefone
        <input name="telefone" maxlength="30">
      </label>
      <button type="submit">Cadastrar paciente</button>
    </form>

    <div style="height:20px"></div>

    ${table(
      ["Nome", "E-mail", "Telefone", "Situação", "Psicólogo", "Ações"],
      rows.map(r => [
        r.nome,
        r.email,
        r.telefone,
        r.situacao,
        r.psicologo,
        {
          html: true,
          value: `<button type="button" data-edit="${r.id}">Editar</button>
                  ${r.situacao === "ativo"
                    ? `<button type="button" data-inactivate="${r.id}">Inativar</button>`
                    : `<button type="button" data-activate="${r.id}">Reativar</button>`}
                  <button type="button" data-delete="${r.id}">Excluir</button>`
        }
      ])
    )}
  `;

  $("#patientForm").onsubmit = async e => {
    e.preventDefault();
    const dados = sanitizarDados(e.target);

    if (!dados.nome) {
      alert("Informe o nome do paciente.");
      return;
    }

    const btn = e.target.querySelector('button[type="submit"]');
    await comBloqueio(btn, async () => {
      try {
        await api("/api/patients", {
          method: "POST",
          body: JSON.stringify(dados)
        });

        e.target.reset();
        await loadDashboard();
        await showView("patients");
      } catch (err) {
        alert(err.message);
      }
    });
  };

  document.querySelectorAll("[data-edit]").forEach(btn => {
    btn.onclick = () => {
      const paciente = rows.find(r => String(r.id) === btn.dataset.edit);
      if (!paciente) return;

      $("#content").innerHTML = `
        <h2>Editar paciente</h2>

        <form id="editPatientForm" class="form-grid">
          <label>
            Nome
            <input name="nome" value="${esc(paciente.nome || "")}" maxlength="120" required>
          </label>

          <label>
            E-mail
            <input name="email" type="email" value="${esc(paciente.email || "")}" maxlength="160">
          </label>

          <label>
            Telefone
            <input name="telefone" value="${esc(paciente.telefone || "")}" maxlength="30">
          </label>

          <div>
            <button type="submit">Salvar alterações</button>
            <button type="button" id="cancelEditPatient">Cancelar</button>
          </div>
        </form>
      `;

      $("#cancelEditPatient").onclick = () => showView("patients");

      $("#editPatientForm").onsubmit = async e => {
        e.preventDefault();
        const dados = sanitizarDados(e.target);

        if (!dados.nome) {
          alert("Informe o nome do paciente.");
          return;
        }

        const submitBtn = e.target.querySelector('button[type="submit"]');
        await comBloqueio(submitBtn, async () => {
          try {
            await api(`/api/patients/${paciente.id}`, {
              method: "PUT",
              body: JSON.stringify({
                nome: dados.nome,
                email: dados.email,
                telefone: dados.telefone,
                data_nascimento: paciente.data_nascimento || null,
                situacao: paciente.situacao || "ativo"
              })
            });

            alert("Paciente atualizado com sucesso!");
            await showView("patients");
            await loadDashboard();
          } catch (err) {
            alert(err.message);
          }
        });
      };
    };
  });

  document.querySelectorAll("[data-delete]").forEach(btn => {
    btn.onclick = async () => {
      const paciente = rows.find(r => String(r.id) === btn.dataset.delete);
      if (!paciente) return;

      if (!confirm(`Deseja realmente excluir o paciente "${paciente.nome}"?`)) {
        return;
      }

      await comBloqueio(btn, async () => {
        try {
          await api(`/api/patients/${paciente.id}`, {
            method: "DELETE"
          });

          alert("Paciente excluído!");
          await showView("patients");
          await loadDashboard();
        } catch (err) {
          alert(err.message);
        }
      });
    };
  });

  document.querySelectorAll("[data-inactivate], [data-activate]").forEach(btn => {
    btn.onclick = async () => {
      const paciente = rows.find(r =>
        String(r.id) === (btn.dataset.inactivate || btn.dataset.activate)
      );

      if (!paciente) return;

      const inativar = Boolean(btn.dataset.inactivate);
      const novaSituacao = inativar ? "inativo" : "ativo";
      const acao = inativar ? "inativar" : "reativar";

      if (!confirm(`Deseja ${acao} o paciente "${paciente.nome}"?`)) {
        return;
      }

      await comBloqueio(btn, async () => {
        try {
          await api(`/api/patients/${paciente.id}`, {
            method: "PUT",
            body: JSON.stringify({
              nome: paciente.nome,
              email: paciente.email || "",
              telefone: paciente.telefone || "",
              data_nascimento: paciente.data_nascimento || null,
              situacao: novaSituacao
            })
          });

          alert(`Paciente ${inativar ? "inativado" : "reativado"} com sucesso!`);
          await showView("patients");
          await loadDashboard();
        } catch (err) {
          alert(err.message);
        }
      });
    };
  });
}

async function renderAppointments(rows) {
  const isAdmin = currentUser.perfil === "administrador";
  const canChoosePsychologist = isAdmin || currentUser.perfil === "atendente";

  let pacientes = [];
  let psicologos = [];

  try {
    pacientes = await api("/api/patients");

    if (canChoosePsychologist) {
      psicologos = await api("/api/psychologists");
    }
  } catch (err) {
    alert(err.message);
    return;
  }

  const pacientesAtivos = pacientes.filter(p => p.situacao === "ativo");

  function opcoesPacientes(selecionado) {
    return pacientesAtivos.map(p =>
      `<option value="${p.id}" ${Number(p.id) === Number(selecionado) ? "selected" : ""}>${esc(p.nome)}</option>`
    ).join("");
  }

  function opcoesPsicologos(selecionado) {
    return psicologos.map(p =>
      `<option value="${p.id}" ${Number(p.id) === Number(selecionado) ? "selected" : ""}>${esc(p.nome)}</option>`
    ).join("");
  }

  $("#content").innerHTML = `
    <h3>Novo atendimento</h3>

    <form id="appointmentForm" class="form-grid">
      <label>
        Paciente
        <select name="paciente_id" required>
          <option value="">Selecione um paciente</option>
          ${opcoesPacientes("")}
        </select>
      </label>

      ${canChoosePsychologist ? `
        <label>
          Psicólogo
          <select name="psicologo_id" required>
            <option value="">Selecione um psicólogo</option>
            ${opcoesPsicologos("")}
          </select>
        </label>
      ` : ""}

      <label>
        Data e hora
        <input name="inicio" type="datetime-local" required>
      </label>

      <label>
        Observação
        <input name="observacao" maxlength="255">
      </label>

      <button type="submit">Cadastrar atendimento</button>
    </form>

    <div style="height:20px"></div>
    <h3>Atendimentos cadastrados</h3>

    ${table(
      ["Data e hora", "Paciente", "Psicólogo", "Status", "Observação", "Ações"],
      rows.map(r => [
        r.inicio,
        r.paciente,
        r.psicologo,
        r.status,
        r.observacao,
        {
          html: true,
          value: `
            ${r.status !== "cancelado"
              ? `
                <button type="button" data-edit-appointment="${r.id}">Editar</button>
                <button type="button" data-cancel-appointment="${r.id}">Cancelar</button>
              `
              : "Cancelado"
            }
          `
        }
      ])
    )}

    <div id="editAppointmentArea"></div>
  `;

  $("#appointmentForm").onsubmit = async e => {
    e.preventDefault();
    const dados = sanitizarDados(e.target);
    const btn = e.target.querySelector('button[type="submit"]');

    await comBloqueio(btn, async () => {
      try {
        await api("/api/appointments", {
          method: "POST",
          body: JSON.stringify(dados)
        });

        alert("Atendimento cadastrado com sucesso!");
        await loadDashboard();
        await showView("appointments");
      } catch (err) {
        alert(err.message);
      }
    });
  };

  document.querySelectorAll("[data-edit-appointment]").forEach(btn => {
    btn.onclick = () => {
      const atendimento = rows.find(r =>
        String(r.id) === btn.dataset.editAppointment
      );

      if (!atendimento) return;

      const area = $("#editAppointmentArea");

      area.innerHTML = `
        <h3>Editar atendimento</h3>

        <form id="editAppointmentForm" class="form-grid">
          <label>
            Paciente
            <select name="paciente_id" required>
              ${opcoesPacientes(atendimento.paciente_id)}
            </select>
          </label>

          ${canChoosePsychologist ? `
            <label>
              Psicólogo
              <select name="psicologo_id" required>
                ${opcoesPsicologos(atendimento.psicologo_id)}
              </select>
            </label>
          ` : ""}

          <label>
            Data e hora
            <input name="inicio" type="datetime-local"
              value="${String(atendimento.inicio || "").replace(" ", "T").slice(0, 16)}"
              required>
          </label>

          <label>
            Observação
            <input name="observacao" maxlength="255" value="${esc(atendimento.observacao || "")}">
          </label>

          <button type="submit">Salvar alterações</button>
          <button type="button" id="cancelEditAppointment">Cancelar edição</button>
        </form>
      `;

      $("#cancelEditAppointment").onclick = () => {
        area.innerHTML = "";
      };

      $("#editAppointmentForm").onsubmit = async e => {
        e.preventDefault();
        const dados = sanitizarDados(e.target);
        const submitBtn = e.target.querySelector('button[type="submit"]');

        await comBloqueio(submitBtn, async () => {
          try {
            await api(`/api/appointments/${atendimento.id}`, {
              method: "PUT",
              body: JSON.stringify(dados)
            });

            alert("Atendimento atualizado com sucesso!");
            await loadDashboard();
            await showView("appointments");
          } catch (err) {
            alert(err.message);
          }
        });
      };
    };
  });

  document.querySelectorAll("[data-cancel-appointment]").forEach(btn => {
    btn.onclick = async () => {
      const confirmar = confirm(
        "Tem certeza de que deseja cancelar este atendimento?"
      );

      if (!confirmar) return;

      await comBloqueio(btn, async () => {
        try {
          await api(`/api/appointments/${btn.dataset.cancelAppointment}/cancel`, {
            method: "PUT"
          });

          alert("Atendimento cancelado com sucesso!");
          await loadDashboard();
          await showView("appointments");
        } catch (err) {
          alert(err.message);
        }
      });
    };
  });
}


function renderUsers(rows) {
  $("#content").innerHTML = `
    <form id="userForm" class="form-grid">
      <label>Nome<input name="nome" maxlength="120" required></label>
      <label>E-mail<input name="email" type="email" maxlength="160" required></label>
      <label>Senha inicial<input name="senha" type="password" minlength="8" required></label>
      <label>Perfil
        <select name="perfil">
          <option value="psicologo">Psicólogo</option>
          <option value="atendente">Atendente</option>
          <option value="administrador">Administrador</option>
        </select>
      </label>
      <button type="submit">Cadastrar usuário</button>
    </form>

    <div style="height:20px"></div>

    ${table(
      ["Nome", "E-mail", "Perfil", "Situação", "Ações"],
      rows.map(r => [
        r.nome,
        r.email,
        r.perfil,
        r.situacao,
        {
          html: true,
          value: `
            ${Number(r.id) === Number(currentUser.id)
              ? '<span>Conta atual</span>'
              : r.situacao === "ativo"
                ? `<button type="button" data-inactivate-user="${r.id}">Desativar</button>`
                : `<button type="button" data-activate-user="${r.id}">Reativar</button>`
            }
          `
        }
      ])
    )}
  `;

  $("#userForm").onsubmit = async e => {
    e.preventDefault();
    const dados = sanitizarDados(e.target);
    const btn = e.target.querySelector('button[type="submit"]');

    await comBloqueio(btn, async () => {
      try {
        await api("/api/users", {
          method: "POST",
          body: JSON.stringify(dados)
        });
        await showView("users");
        await loadDashboard();
      } catch (err) {
        alert(err.message);
      }
    });
  };

  document.querySelectorAll(
    "[data-inactivate-user], [data-activate-user]"
  ).forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.inactivateUser || btn.dataset.activateUser;
      const usuario = rows.find(r => String(r.id) === String(id));

      if (!usuario) return;

      const inativar = btn.hasAttribute("data-inactivate-user");
      const novaSituacao = inativar ? "inativo" : "ativo";

      if (!confirm(
        `Deseja realmente ${inativar ? "desativar" : "reativar"} a conta de ${usuario.nome}?`
      )) {
        return;
      }

      await comBloqueio(btn, async () => {
        try {
          await api(`/api/users/${id}`, {
            method: "PATCH",
            body: JSON.stringify({
              situacao: novaSituacao
            })
          });

          alert(
            `Conta de ${usuario.nome} ${inativar ? "desativada" : "reativada"} com sucesso!`
          );

          await showView("users");
          await loadDashboard();
        } catch (err) {
          alert(err.message);
        }
      });
    };
  });
}

async function renderPsychologists(rows) {
  let usuarios = [];

  try {
    usuarios = await api("/api/users");
  } catch (err) {
    $("#content").innerHTML = `<p class="msg">${esc(err.message)}</p>`;
    return;
  }

  const vinculados = new Set(rows.map(p => String(p.email).toLowerCase()));

  const disponiveis = usuarios.filter(u =>
    u.perfil === "psicologo" &&
    !vinculados.has(String(u.email).toLowerCase())
  );

  $("#content").innerHTML = `
    <h3>Cadastrar dados profissionais</h3>

    <form id="psychologistForm" class="form-grid">
      <label>
        Usuário
        <select name="usuario_id" required>
          <option value="">Selecione um usuário</option>
          ${disponiveis.map(u =>
            `<option value="${u.id}">${esc(u.nome)} — ${esc(u.email)}</option>`
          ).join("")}
        </select>
      </label>

      <label>
        CRP
        <input name="crp" maxlength="30" required>
      </label>

      <label>
        Área de atuação
        <input name="area_atuacao" maxlength="120" required>
      </label>

      <label>
        Telefone (opcional)
        <input name="telefone" maxlength="30">
      </label>

      <button type="submit" ${disponiveis.length === 0 ? "disabled" : ""}>
        Cadastrar psicólogo
      </button>

      ${disponiveis.length === 0
        ? "<p>Não há usuários com perfil de psicólogo disponíveis para vincular.</p>"
        : ""}
    </form>

    <div style="height:20px"></div>
    <h3>Psicólogos cadastrados</h3>

    ${table(
      ["ID", "Nome", "E-mail", "CRP", "Área de atuação", "Telefone"],
      rows.map(p => [
        p.id, p.nome, p.email, p.crp, p.area_atuacao, p.telefone
      ])
    )}
  `;

  $("#psychologistForm").onsubmit = async e => {
    e.preventDefault();
    const dados = sanitizarDados(e.target);
    const btn = e.target.querySelector('button[type="submit"]');

    await comBloqueio(btn, async () => {
      try {
        await api("/api/psychologists", {
          method: "POST",
          body: JSON.stringify(dados)
        });

        alert("Dados profissionais cadastrados!");
        await showView("psychologists");
      } catch (err) {
        alert(err.message);
      }
    });
  };
}

function renderLogs(rows) {
  $("#content").innerHTML = table(
    ["Data", "Usuário", "Ação", "Entidade", "ID", "Detalhes"],
    rows.map(r => [r.criado_em, r.usuario, r.acao, r.entidade, r.entidade_id, r.detalhes])
  );
}
