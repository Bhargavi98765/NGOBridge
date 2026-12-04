// FrontEnd/assets/js/main.js

(function () {
  function pathInfo() {
    const p = (window.location.pathname || "").replace(/\\/g, "/");
    const roleMatch = p.match(/\/(volunteer|donor|ngo|admin)\//);
    const isPublic = p.includes("/public/");
    const isAuth = p.includes("/auth/");
    return {
      pathname: p,
      role: roleMatch ? roleMatch[1] : null,
      isPublic,
      isAuth
    };
  }

  function resolveLink(target) {
    const info = pathInfo();

    if (info.isPublic) {
      if (target.startsWith("public/")) return "./" + target.replace("public/", "");
      return "../" + target;
    }

    if (info.isAuth) {
      if (target.startsWith("public/")) return "../public/" + target.replace("public/", "");
      if (target.startsWith("auth/")) return "./" + target.replace("auth/", "");
      return "../" + target;
    }

    if (info.role) {
      if (target.startsWith(info.role + "/")) return "./" + target.replace(info.role + "/", "");
      if (target.startsWith("public/")) return "../public/" + target.replace("public/", "");
      if (target.startsWith("auth/")) return "../auth/" + target.replace("auth/", "");
      return "../" + target;
    }

    return target;
  }

  function wireLinks(root) {
    root.querySelectorAll("[data-link]").forEach((el) => {
      const t = el.getAttribute("data-link");
      if (!t) return;
      const href = resolveLink(t);

      if (el.tagName.toLowerCase() === "a") {
        el.setAttribute("href", href);
      } else {
        el.onclick = () => {
          window.location.href = href;
        };
      }
    });
  }

  function dashboardLinkForRole(role) {
    if (role === "volunteer") return resolveLink("volunteer/dashboard.html");
    if (role === "donor") return resolveLink("donor/dashboard.html");
    if (role === "ngo") return resolveLink("ngo/dashboard.html");
    if (role === "admin") return resolveLink("admin/dashboard.html");
    return resolveLink("public/index.html");
  }

  function wireBurger(root) {
    const burger = root.querySelector("#navBurger");
    const links = root.querySelector("#navLinks");
    if (!burger || !links) return;

    burger.onclick = () => links.classList.toggle("open");

    links.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => links.classList.remove("open"));
    });
  }

  function readStoredUser() {
    try {
      return JSON.parse(localStorage.getItem("ngobridge_user") || "{}");
    } catch (err) {
      return {};
    }
  }

  function wireAuthUI(root) {
    const token = localStorage.getItem("ngobridge_token") || "";
    const role = localStorage.getItem("ngobridge_role") || "";
    const storedUser = readStoredUser();
    const name = storedUser.name || localStorage.getItem("ngobridge_name") || "";

    const isLoggedIn = !!token;

    const joinCta = root.querySelector("#navJoinCta");
    const userWrap = root.querySelector("#navUserWrap");
    const userName = root.querySelector("#navUserName");
    const dashLink = root.querySelector("#navDashLink");
    const logoutBtnNew = root.querySelector("#navLogoutBtn");

    const ngoVolunteers = root.querySelector("#navNgoVolunteers");
    const ngoDonations = root.querySelector("#navNgoDonations");

    const logoutOld = root.querySelector("#navLogout");

    if (joinCta) joinCta.style.display = isLoggedIn ? "none" : "inline-flex";
    if (userWrap) userWrap.style.display = isLoggedIn ? "inline-flex" : "none";
    if (userName) userName.textContent = name || "Account";
    if (dashLink) dashLink.setAttribute("href", dashboardLinkForRole(role));

    const isNgo = isLoggedIn && role === "ngo";

    if (ngoVolunteers) {
      ngoVolunteers.style.display = isNgo ? "block" : "none";
      ngoVolunteers.setAttribute("href", resolveLink("ngo/volunteers.html"));
    }

    if (ngoDonations) {
      ngoDonations.style.display = isNgo ? "block" : "none";
      ngoDonations.setAttribute("href", resolveLink("ngo/donations.html"));
    }

    const userBtn = root.querySelector("#navUserBtn");
    const menu = root.querySelector("#navUserMenu");
    if (userBtn && menu) {
      const closeMenu = () => menu.classList.remove("open");

      userBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        menu.classList.toggle("open");
      });

      document.addEventListener("click", (e) => {
        if (!root.contains(e.target)) return;
        if (!menu.contains(e.target) && e.target !== userBtn) closeMenu();
      });

      window.addEventListener("scroll", closeMenu, { passive: true });
    }

    if (logoutOld) logoutOld.style.display = isLoggedIn ? "inline-flex" : "none";

    async function doLogout() {
      try {
        if (window.AuthClient?.logoutUser) {
          await window.AuthClient.logoutUser();
        }
      } catch (e) {
        console.error("Logout error:", e);
      } finally {
        localStorage.removeItem("ngobridge_token");
        localStorage.removeItem("ngobridge_role");
        localStorage.removeItem("ngobridge_userId");
        localStorage.removeItem("ngobridge_name");
        localStorage.removeItem("ngobridge_user");
        window.location.href = resolveLink("public/index.html");
      }
    }

    logoutBtnNew?.addEventListener("click", (e) => {
      e.preventDefault();
      doLogout();
    });

    logoutOld?.addEventListener("click", (e) => {
      e.preventDefault();
      doLogout();
    });
  }

  function setupReveal() {
    const items = document.querySelectorAll("[data-reveal]");
    if (!items.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("reveal-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    items.forEach((el) => io.observe(el));
  }

  async function injectComponent(targetId, url) {
    const el = document.getElementById(targetId);
    if (!el) return;

    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      el.innerHTML = await res.text();

      wireLinks(el);
      wireBurger(el);
      wireAuthUI(el);
    } catch (err) {
      console.warn(`[NGOBridge] Component failed: ${url}`, err);
      el.innerHTML = "";
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    if (window.AuthClient && AuthClient.getToken()) {
      await AuthClient.refreshSession();
    }

    const info = pathInfo();
    const base = info.isPublic || info.isAuth || info.role ? ".." : ".";

    await injectComponent("navbar", `${base}/assets/components/navbar.html`);
    await injectComponent("footer", `${base}/assets/components/footer.html`);

    setupReveal();
  });
})();