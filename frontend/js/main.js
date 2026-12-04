const serviceDetails = {
  frontend: {
    name: "Frontend",
    icon: "fa-window-maximize",
    color: "#78a5ff",
    info: {
      container: "frontend",
      port: "Vercel container :8080",
      network: "Public entry point",
      depends: "Auth, settings, notifications, and uploads through Vercel service bindings",
      health: "HTTP /health"
    }
  },
  auth: {
    name: "Auth",
    icon: "fa-key",
    color: "#c5a1ff",
    info: {
      container: "auth service",
      port: "Vercel container :8080",
      network: "Internal",
      depends: "MongoDB Atlas",
      health: "HTTP /health"
    }
  },
  settings: {
    name: "Settings",
    icon: "fa-sliders",
    color: "#78d8c2",
    info: {
      container: "setting service",
      port: "Vercel container :8080",
      network: "Internal",
      depends: "MongoDB Atlas",
      health: "HTTP /health"
    }
  },
  notifications: {
    name: "Notifications",
    icon: "fa-bell",
    color: "#ffc978",
    info: {
      container: "notification service",
      port: "Vercel container :8080",
      network: "Internal",
      depends: "MongoDB Atlas and optional SMTP",
      health: "HTTP /health"
    }
  },
  upload: {
    name: "Uploads",
    icon: "fa-cloud-arrow-up",
    color: "#ff92ae",
    info: {
      container: "upload service",
      port: "Vercel container :8080",
      network: "Internal",
      depends: "MongoDB Atlas and Vercel Blob",
      health: "HTTP /health"
    }
  },
  mongodb: {
    name: "MongoDB Atlas",
    icon: "fa-database",
    color: "#78d8c2",
    info: {
      container: "Managed MongoDB Atlas",
      port: "Managed service",
      network: "Database connection",
      depends: "Auth, settings, notifications, and uploads",
      health: "MongoDB connectivity check"
    }
  },
  blob: {
    name: "Vercel Blob",
    icon: "fa-box-archive",
    color: "#ffc978",
    info: {
      container: "Managed Vercel Blob store",
      port: "Managed service",
      network: "Private object storage",
      depends: "Upload service",
      health: "BLOB_READ_WRITE_TOKEN configured"
    }
  }
};

const connectionDefinitions = [
  { from: "frontend", to: "auth", type: "request" },
  { from: "frontend", to: "settings", type: "request" },
  { from: "frontend", to: "notifications", type: "request" },
  { from: "frontend", to: "upload", type: "request" },
  { from: "auth", to: "mongodb", type: "database" },
  { from: "settings", to: "mongodb", type: "database" },
  { from: "notifications", to: "mongodb", type: "database" },
  { from: "upload", to: "mongodb", type: "database" },
  { from: "upload", to: "blob", type: "storage" }
];

const topologyStage = document.getElementById("topology-stage");
const connectorSvg = topologyStage.querySelector(".topology-connectors");
const topologyNodes = new Map(
  [...topologyStage.querySelectorAll("[data-node]")].map((node) => {
    const service = serviceDetails[node.dataset.node];
    node.style.setProperty("--node-accent", service.color);
    return [node.dataset.node, node];
  })
);

const connectors = connectionDefinitions.map((definition) => {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.classList.add("topology-connector", `topology-connector--${definition.type}`);
  path.setAttribute("marker-end", `url(#arrow-${definition.type})`);
  connectorSvg.append(path);
  return { ...definition, path };
});

function drawConnections() {
  const stageBounds = topologyStage.getBoundingClientRect();
  if (!stageBounds.width || !stageBounds.height) return;

  connectorSvg.setAttribute("viewBox", `0 0 ${stageBounds.width} ${stageBounds.height}`);

  connectors.forEach(({ from, to, path }) => {
    const source = topologyNodes.get(from).getBoundingClientRect();
    const target = topologyNodes.get(to).getBoundingClientRect();
    const startX = source.right - stageBounds.left;
    const startY = source.top + source.height / 2 - stageBounds.top;
    const endX = target.left - stageBounds.left;
    const endY = target.top + target.height / 2 - stageBounds.top;
    const curve = Math.max(20, Math.abs(endX - startX) * 0.46);
    const direction = endX >= startX ? 1 : -1;

    path.setAttribute(
      "d",
      `M ${startX} ${startY} C ${startX + curve * direction} ${startY}, ${endX - curve * direction} ${endY}, ${endX} ${endY}`
    );
  });
}

topologyNodes.forEach((node, id) => {
  node.addEventListener("click", () => openServiceDetails(id, node));
});

function highlightConnections(serviceId) {
  topologyNodes.forEach((node, id) => {
    node.classList.toggle("is-selected", id === serviceId);
  });

  connectors.forEach(({ from, to, path }) => {
    path.classList.toggle("is-active", from === serviceId || to === serviceId);
  });
}

const modal = document.getElementById("service-modal");
const modalDialog = modal.querySelector(".modal-content");
const modalClose = document.getElementById("modal-close");
const modalTitle = document.getElementById("modal-title");
const modalIcon = document.getElementById("modal-icon");
const modalContainer = document.getElementById("modal-container");
const modalPort = document.getElementById("modal-port");
const modalNetwork = document.getElementById("modal-network");
const modalDepends = document.getElementById("modal-depends");
const modalHealth = document.getElementById("modal-health");
let lastFocusedNode = null;

function openServiceDetails(serviceId, trigger) {
  const service = serviceDetails[serviceId];
  lastFocusedNode = trigger;
  highlightConnections(serviceId);

  modalTitle.textContent = service.name;
  modalIcon.style.backgroundColor = service.color;
  modalIcon.style.boxShadow = `0 0 18px ${service.color}55`;
  modalIcon.querySelector("i").className = `fa-solid ${service.icon}`;
  modalContainer.textContent = service.info.container;
  modalPort.textContent = service.info.port;
  modalNetwork.textContent = service.info.network;
  modalDepends.textContent = service.info.depends;
  modalHealth.textContent = service.info.health;
  modal.setAttribute("aria-hidden", "false");
  modal.classList.add("active");
  document.body.classList.add("modal-open");
  modalClose.focus();
}

function closeServiceDetails() {
  if (!modal.classList.contains("active")) return;

  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  highlightConnections("");
  if (lastFocusedNode?.isConnected) lastFocusedNode.focus();
  lastFocusedNode = null;
}

modalClose.addEventListener("click", closeServiceDetails);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeServiceDetails();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeServiceDetails();
});
modalDialog.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;

  const focusableElements = modalDialog.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault();
    lastElement.focus();
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
});

if ("ResizeObserver" in window) {
  new ResizeObserver(drawConnections).observe(topologyStage);
} else {
  window.addEventListener("resize", drawConnections);
}

requestAnimationFrame(drawConnections);
