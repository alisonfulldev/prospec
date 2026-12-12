/*
 * Modelo "Clínica Sorriso" (iadonto.com.br/site-para-dentista) preenchido com o JSON da clínica.
 *   site/?c=slug      -> lê ../clinicas/slug.json (o link que vai para o dentista)
 *   site/?local=slug  -> lê do painel neste aparelho (prévia antes de publicar)
 */
(function () {
  "use strict";

  var STORAGE_KEY = "iadonto-prospec-v1";
  var app = document.getElementById("app");
  var params = new URLSearchParams(location.search);
  var slug = params.get("c");
  var localSlug = params.get("local");

  var ICONS = {
    menu: '<path d="M4 8h16M4 16h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    location: '<path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11Zm0-9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/>',
    person: '<path d="M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM5 20a7 7 0 0 1 14 0"/>',
    clock: '<path d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 4.5V12l3 2"/>',
    sparkle: '<path d="M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M6 18l2.5-2.5m7-7L18 6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18.5h4m-3.5-13h3"/>',
    tooth: '<path d="M12 4.2C8 1 4.2 3.7 4.2 8c0 2.6 1.4 4.1 2 7.2.5 2.9 1.1 5.8 2.7 5.8 1.5 0 1.1-6.2 3.1-6.2s1.6 6.2 3.1 6.2c1.6 0 2.2-2.9 2.7-5.8.6-3.1 2-4.6 2-7.2 0-4.3-3.8-7-7.8-3.8Z"/>',
    whatsapp: '<path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.5l-4.4 1.2 1.2-4.3a8.5 8.5 0 1 1 15.8-4.4Z"/><path d="M9 8.5c-.6.6-.4 1.8.7 3.2.9 1.2 2.5 2.5 3.8 2.9 1 .3 1.8-.1 2-.8l-1.8-1.2-.8.8c-1.2-.6-2.1-1.6-2.7-2.8l.7-.7-1-1.8Z"/>'
  };

  function icon(name) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICONS[name] + "</svg>";
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function waLink(number, text) {
    return "https://wa.me/" + number + (text ? "?text=" + encodeURIComponent(text) : "");
  }

  function formatPhone(n) {
    if (!n) return "";
    var d = n.indexOf("55") === 0 ? n.slice(2) : n;
    if (d.length === 11) return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
    if (d.length === 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return n;
  }

  function rate(n) { return Number(n).toFixed(1).replace(".", ","); }
  function nf(n) { return Number(n).toLocaleString("pt-BR"); }

  function excerpt(text, max) {
    var t = String(text).replace(/\s+/g, " ").trim();
    if (t.length <= max) return t;
    var cut = t.lastIndexOf(" ", max);
    return t.slice(0, cut > 0 ? cut : max) + "…";
  }

  function stars(v) {
    var full = Math.max(0, Math.min(5, Math.round(v)));
    return '<span class="clinic-sorriso-site__review-stars" aria-label="' + v + ' de 5 estrelas">' + "★★★★★".slice(0, full) + "☆☆☆☆☆".slice(0, 5 - full) + "</span>";
  }

  function action(label, href, opts) {
    opts = opts || {};
    var internal = href.charAt(0) === "#";
    return '<a class="clinic-sorriso-site__action ' + (opts.cls || "") + '" href="' + esc(href) + '"' +
      (internal ? ' data-scroll="' + esc(href.slice(1)) + '"' : ' target="_blank" rel="noopener noreferrer"') +
      ">" + esc(label) + icon(opts.icon || "arrow") + "</a>";
  }

  function showStatus(title, text) {
    app.innerHTML = '<div class="site-status"><div><h1>' + esc(title) + "</h1><p>" + esc(text) + "</p></div></div>";
  }

  /* ---------------- carregar dados ---------------- */

  function fromLocal(s) {
    try {
      var db = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      var lead = (db.leads || []).filter(function (l) { return l.slug === s; })[0];
      if (!lead) return null;
      var st = db.settings || {};
      return {
        nome: lead.displayName, bairro: lead.neighborhood, cidade: lead.city, uf: lead.state,
        endereco: lead.address, telefone: lead.phone, whatsapp: lead.whatsapp,
        nota: lead.rating, totalAvaliacoes: lead.ratingCount, horarios: lead.hours,
        avaliacoes: (lead.reviews || []).map(function (r) { return { autor: r.author, nota: r.rating, texto: r.text }; }),
        whatsappIadonto: st.iadontoWhatsapp || null,
        _preview: true
      };
    } catch (e) {
      return null;
    }
  }

  if (localSlug) {
    var d = fromLocal(localSlug);
    if (d) render(d); else showStatus("Prévia não encontrada", "Essa clínica não está salva neste aparelho.");
  } else if (slug && /^[a-z0-9-]+$/.test(slug)) {
    fetch("../clinicas/" + slug + ".json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(render)
      .catch(function () { showStatus("Prévia não encontrada", "Este link não existe ou ainda está sendo publicado. Tente de novo em 1 minuto."); });
  } else {
    showStatus("Prévia não encontrada", "Link incompleto.");
  }

  /* ---------------- montar o site ---------------- */

  function render(d) {
    var name = d.nome || "Clínica";
    var place = d.bairro || d.cidade || "";
    var cityLine = [d.cidade, d.uf].filter(Boolean).join(" - ");
    var hours = d.horarios || [];
    var preview = Boolean(d._preview);
    var contactHref, contactIcon, contactLabel;
    if (d.whatsapp) {
      contactHref = waLink(d.whatsapp, "Olá! Vim pelo site da " + name + " e gostaria de agendar uma avaliação.");
      contactIcon = "whatsapp"; contactLabel = "Agendar pelo WhatsApp";
    } else if (d.telefone) {
      contactHref = "tel:" + String(d.telefone).replace(/[^\d+]/g, "");
      contactIcon = "phone"; contactLabel = "Ligar para a clínica";
    } else {
      contactHref = "#localizacao"; contactIcon = "location"; contactLabel = "Como chegar";
    }
    var showRating = d.nota != null && d.nota >= 4 && (d.totalAvaliacoes || 0) >= 3;
    var reviews = (d.avaliacoes || []).filter(function (r) { return r.nota >= 4 && String(r.texto || "").length >= 40; }).slice(0, 3);
    var phoneDisplay = d.whatsapp ? formatPhone(d.whatsapp) : (d.telefone || "");
    var mapQuery = encodeURIComponent(name + ", " + (d.endereco || cityLine));
    var pitch = !preview && d.whatsappIadonto;

    document.title = name + " · prévia do site";

    var nav = [["Tratamentos", "tratamentos"], ["Ortodontia", "ortodontia"], ["Planos", "planos"], ["Localização", "localizacao"], ["Avaliação", "agendamento"]];
    var benefits = [
      ["01", "Mais confiança para sorrir.", "Um plano claro para acompanhar cada etapa do alinhamento."],
      ["02", "Acompanhamento especializado.", "Informação e cuidado próximos durante sua jornada."],
      ["03", "Opções de tratamento.", "Conheça possibilidades e converse com a equipe na avaliação."],
      ["04", "Um plano pensado para você.", "A decisão acontece com escuta, contexto e orientação responsável."]
    ];
    var appliances = [
      ["01", "Aparelho metálico tradicional", "Uma opção conhecida para diferentes planos ortodônticos."],
      ["02", "Aparelho estético", "Alternativas discretas para quem busca outro visual."],
      ["03", "Alinhador transparente", "Uma possibilidade que pode ser avaliada com o especialista."],
      ["04", "Avaliação personalizada", "O primeiro passo para entender o que faz sentido para você."]
    ];
    var treatments = [
      ["01", "Limpeza dental", "Cuidado preventivo para manter seu sorriso saudável."],
      ["02", "Restauração", "Converse com a equipe sobre as possibilidades de cuidado."],
      ["03", "Clareamento dental", "Informação clara para planejar seu próximo passo."],
      ["04", "Próteses dentárias", "Alternativas avaliadas de forma individual."],
      ["05", "Clínica geral", "Atendimento para diferentes necessidades odontológicas."]
    ];
    var steps = [
      ["01", "Conheça a clínica.", "Veja informações e possibilidades."],
      ["02", "Agende pelo WhatsApp.", "Consulte horários disponíveis."],
      ["03", "Avaliação com especialista.", "Converse sobre seus objetivos."],
      ["04", "Inicie seu tratamento.", "Defina os próximos passos com a equipe."]
    ];
    var differentials = [
      ["Atendimento humanizado", "Escuta e clareza desde o primeiro contato."],
      ["Planejamento personalizado", "Um caminho apresentado com responsabilidade."],
      ["Tecnologia odontológica", "Estrutura para apoiar a experiência do paciente."],
      ["Acompanhamento profissional", "Informações para seguir cada etapa."]
    ];
    var faq = [];
    if (d.endereco) faq.push(["Onde fica a clínica e qual o horário?", "Estamos em " + d.endereco + "." + (hours.length ? " Horários: " + hours.join("; ") + "." : "")]);
    faq.push(
      ["Como funciona a avaliação odontológica?", "A avaliação é o momento de conversar com a equipe, conhecer a clínica e entender quais possibilidades podem ser discutidas com o profissional responsável."],
      ["Qual aparelho é mais indicado para mim?", "A indicação depende da avaliação individual com o especialista, considerando o seu caso e os seus objetivos."],
      ["É possível iniciar um tratamento após a avaliação?", "A clínica explica os próximos passos e as condições de atendimento após a avaliação, conforme cada caso."],
      ["Como posso agendar um atendimento?", d.whatsapp ? "Toque em “Agendar pelo WhatsApp” e fale direto com a nossa equipe para consultar horários." : "Entre em contato pelo telefone da clínica para consultar horários e solicitar uma avaliação."],
      ["Como consultar as condições de pagamento?", "As condições são informadas pela equipe durante o contato, de acordo com o tratamento indicado."]
    );

    function map(list, fn) { return list.map(fn).join(""); }

    var experienceFig = reviews[0]
      ? stars(reviews[0].nota) + "<strong>“" + esc(excerpt(reviews[0].texto, 150)) + "”</strong><span>" + esc(reviews[0].autor) + "</span>"
      : "<strong>Cuidado e acolhimento</strong><span>Uma experiência pensada para deixar o próximo passo mais claro.</span>";
    var experienceNotes = reviews.length >= 3
      ? map(reviews.slice(1, 3), function (r) {
          return "<article>" + icon("person") + "<h3>" + esc(r.autor) + "</h3><p>“" + esc(excerpt(r.texto, 120)) + "”</p>" + stars(r.nota) + "</article>";
        })
      : "<article>" + icon("person") + "<h3>Atenção durante o atendimento</h3><p>Uma conversa cuidadosa para apresentar a jornada.</p></article>" +
        "<article>" + icon("check") + "<h3>Clareza nas orientações</h3><p>Informações organizadas para facilitar decisões.</p></article>";

    var html =
      '<div class="clinic-sorriso-site' + (pitch ? " clinic-sorriso-site--with-pitch" : "") + '">' +
      '<div class="clinic-sorriso-site__notice">Prévia de site criada para ' + esc(name) + "</div>" +

      '<header class="clinic-sorriso-site__header">' +
        '<a class="clinic-sorriso-site__brand" href="#inicio" data-scroll="inicio">' + icon("tooth") + esc(name) + "</a>" +
        '<button class="clinic-sorriso-site__menu-toggle" type="button" aria-expanded="false" aria-controls="clinic-nav"><span class="visually-hidden">Menu</span>' + icon("menu") + "</button>" +
        '<nav id="clinic-nav" aria-label="Navegação">' + map(nav, function (n) { return '<a href="#' + n[1] + '" data-scroll="' + n[1] + '">' + n[0] + "</a>"; }) + "</nav>" +
        '<a class="clinic-sorriso-site__header-cta" href="#agendamento" data-scroll="agendamento">Agendar ' + icon("arrow") + "</a>" +
      "</header>" +

      "<main>" +
      '<section id="inicio" aria-labelledby="clinic-title"><div class="demo-hero"><div class="demo-hero__inner">' +
        '<div class="demo-hero__copy">' +
          '<p class="demo-hero__eyebrow">' + esc(place ? "Odontologia em " + place : "Odontologia especializada") + "</p>" +
          '<h1 class="demo-hero__title" id="clinic-title">Seu sorriso <em>alinhado com qualidade.</em></h1>' +
          '<p class="demo-hero__lead">Uma clínica odontológica' + (d.cidade ? " em " + esc(d.cidade) : "") + " preparada para cuidar do seu sorriso com atenção, tecnologia e conforto.</p>" +
          '<div class="demo-hero__actions">' + action(contactLabel, contactHref, { cls: "demo-hero__cta", icon: contactIcon }) + action("Ver tratamentos", "#tratamentos", { cls: "demo-hero__link" }) + "</div>" +
          (showRating ? '<p class="demo-hero__rating"><span class="demo-hero__stars" aria-hidden="true">★★★★★</span><span><b>' + rate(d.nota) + "</b> no Google · " + nf(d.totalAvaliacoes) + " avaliações</span></p>" : "") +
          '<ul class="demo-hero__services" aria-label="Tratamentos">' + map(["Implantes", "Ortodontia", "Clareamento"], function (s) { return "<li>" + icon("check") + s + "</li>"; }) + "</ul>" +
        "</div>" +
        '<div class="demo-hero__portrait"><img src="../assets/hero-clinica-sorriso-recorte.webp" alt="Paciente sorrindo" decoding="async"></div>' +
      "</div></div></section>" +

      '<section class="clinic-sorriso-site__intro" aria-labelledby="intro-title">' +
        '<p class="clinic-sorriso-site__eyebrow">Sobre nós</p><h2 id="intro-title">Cuidado próximo para cada sorriso.</h2>' +
        "<p>Combinamos especialistas em odontologia com atendimento personalizado para cada paciente sorrir com confiança.</p>" +
        action("Conheça a clínica", "#sobre") +
        '<div class="clinic-sorriso-site__intro-mark" aria-hidden="true">' + icon("tooth") + "</div>" +
      "</section>" +

      '<section class="clinic-sorriso-site__orthodontia" id="ortodontia" aria-labelledby="ortho-title">' +
        '<div class="clinic-sorriso-site__section-heading clinic-sorriso-site__section-heading--split"><div><p class="clinic-sorriso-site__eyebrow">Ortodontia</p><h2 id="ortho-title">Aparelho dental para alinhar seu sorriso e melhorar sua confiança.</h2></div><p>Conheça as possibilidades e converse com a nossa equipe na avaliação.</p></div>' +
        '<div class="clinic-sorriso-site__orthodontia-grid"><div class="clinic-sorriso-site__benefit-grid">' +
          map(benefits, function (b) { return "<article><span>" + b[0] + "</span>" + icon("sparkle") + "<h3>" + b[1] + "</h3><p>" + b[2] + "</p></article>"; }) +
        '</div><figure class="clinic-sorriso-site__orthodontia-photo"><img src="../assets/demo-paciente.jpg" alt="Paciente sorrindo durante uma consulta" loading="lazy" decoding="async"><figcaption>Seu sorriso. Seu tratamento.</figcaption></figure></div>' +
      "</section>" +

      '<section class="clinic-sorriso-site__appliances" aria-labelledby="appliances-title">' +
        '<div class="clinic-sorriso-site__section-heading clinic-sorriso-site__section-heading--split"><h2 id="appliances-title">Qual aparelho combina com o seu sorriso?</h2><p>Conheça algumas possibilidades e fale com a clínica para saber mais sobre o atendimento.</p></div>' +
        '<div class="clinic-sorriso-site__appliance-grid">' + map(appliances, function (a) { return "<article><span>" + a[0] + "</span><div><h3>" + a[1] + "</h3><p>" + a[2] + "</p></div>" + icon("arrow") + "</article>"; }) + "</div>" +
        '<figure class="clinic-sorriso-site__wide-photo"><img src="../assets/demo-consulta.jpg" alt="Paciente em consulta odontológica" loading="lazy" decoding="async"></figure>' +
      "</section>" +

      '<section class="clinic-sorriso-site__process" aria-labelledby="process-title">' +
        '<p class="clinic-sorriso-site__eyebrow">Como funciona</p><h2 id="process-title">Começar é mais fácil do que você imagina.</h2><p>Uma jornada organizada para conhecer a clínica e conversar sobre o atendimento.</p>' +
        "<ol>" + map(steps, function (s) { return "<li><span>" + s[0] + "</span>" + icon("arrow") + "<h3>" + s[1] + "</h3><p>" + s[2] + "</p></li>"; }) + "</ol>" +
      "</section>" +

      '<section class="clinic-sorriso-site__treatments" id="tratamentos" aria-labelledby="treatments-title">' +
        '<div class="clinic-sorriso-site__section-heading clinic-sorriso-site__section-heading--split"><h2 id="treatments-title">Tudo para cuidar do seu sorriso em um só lugar.</h2><p>Conheça as principais áreas de cuidado e consulte a equipe sobre cada tratamento.</p></div>' +
        '<div class="clinic-sorriso-site__treatment-grid">' + map(treatments, function (t) { return "<article><span>" + t[0] + "</span><h3>" + t[1] + "</h3><p>" + t[2] + "</p></article>"; }) + "</div>" +
      "</section>" +

      '<section class="clinic-sorriso-site__plans" id="planos" aria-labelledby="plans-title">' +
        '<p class="clinic-sorriso-site__eyebrow">Atendimento</p><h2 id="plans-title">Conheça as opções de atendimento odontológico.</h2><p>Converse com a equipe para conhecer as formas de atendimento e pagamento disponíveis.</p>' +
        '<div class="clinic-sorriso-site__plan-grid">' + map(["Atendimento particular", "Consulta de avaliação", "Opções de pagamento", "Planejamento individual", "Atendimento familiar", "Acompanhamento odontológico"], function (t, i) { return "<span><b>0" + (i + 1) + "</b>" + t + "</span>"; }) + "</div>" +
        action("Consultar atendimento", contactHref, { icon: contactIcon }) +
      "</section>" +

      '<section class="clinic-sorriso-site__map" id="localizacao" aria-labelledby="location-title">' +
        '<div><p class="clinic-sorriso-site__eyebrow">Localização</p><h2 id="location-title">Tem sempre um cuidado perto de você.</h2><div class="clinic-sorriso-site__map-info">' +
          (d.endereco ? "<div>" + icon("location") + "<span>" + esc(d.endereco) + "</span></div>" : "") +
          (phoneDisplay ? "<div>" + icon(contactIcon === "location" ? "phone" : contactIcon) + '<a href="' + esc(contactHref) + '" target="_blank" rel="noopener noreferrer">' + esc(phoneDisplay) + "</a></div>" : "") +
          (hours.length ? "<div>" + icon("clock") + '<ul class="clinic-sorriso-site__hours">' + map(hours, function (h) { return "<li>" + esc(h) + "</li>"; }) + "</ul></div>" : "") +
        "</div></div>" +
        '<div class="clinic-sorriso-site__map-art clinic-sorriso-site__map-art--live"><iframe title="Mapa" src="https://www.google.com/maps?q=' + mapQuery + '&hl=pt-BR&z=16&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>' +
      "</section>" +

      '<section class="clinic-sorriso-site__about" id="sobre" aria-labelledby="about-title">' +
        '<div class="clinic-sorriso-site__about-photo"><h2 id="about-title">Conheça ' + esc(name) + '.</h2><img src="../assets/bannermobile.webp" alt="Dentista sorrindo" loading="lazy" decoding="async"></div>' +
        '<div class="clinic-sorriso-site__about-copy"><p class="clinic-sorriso-site__eyebrow">Nossos diferenciais</p><h2>Cuidar do sorriso pode ser mais simples, perto e acessível.</h2><div class="clinic-sorriso-site__differentials">' +
          map(differentials, function (x) { return "<div>" + icon("check") + "<h3>" + x[0] + "</h3><p>" + x[1] + "</p></div>"; }) +
        "</div></div>" +
      "</section>" +

      '<section class="clinic-sorriso-site__experience" aria-labelledby="experience-title">' +
        '<div class="clinic-sorriso-site__experience-title"><p class="clinic-sorriso-site__eyebrow">' + (reviews.length ? "Avaliações no Google" : "Experiência de atendimento") + '</p><h2 id="experience-title">Sorrisos que contam histórias.</h2><p>' +
          (showRating ? "Nota " + rate(d.nota) + " com " + nf(d.totalAvaliacoes) + " avaliações de pacientes no Google." : "Cuidado, escuta e acolhimento em cada etapa do atendimento.") + "</p></div>" +
        '<figure class="clinic-sorriso-site__experience-feature"><img src="../assets/demo-paciente.jpg" alt="Paciente conversando com profissional" loading="lazy" decoding="async"><figcaption>' + experienceFig + "</figcaption></figure>" +
        '<div class="clinic-sorriso-site__experience-notes">' + experienceNotes + "</div>" +
      "</section>" +

      '<section class="clinic-sorriso-site__faq" aria-labelledby="faq-title">' +
        '<div class="clinic-sorriso-site__faq-copy"><p class="clinic-sorriso-site__eyebrow">Perguntas frequentes</p><h2 id="faq-title">Tudo claro antes de começar.</h2><p>Respostas objetivas para as dúvidas mais comuns sobre o primeiro contato.</p>' + action("Fale com a clínica", contactHref, { icon: contactIcon }) + "</div>" +
        '<div class="clinic-sorriso-site__faq-list">' + map(faq, function (f) {
          return '<div class="clinic-sorriso-site__faq-item"><button type="button" aria-expanded="false"><span>' + esc(f[0]) + "</span>" + icon("plus") + '</button><p hidden>' + esc(f[1]) + "</p></div>";
        }) + "</div>" +
      "</section>" +

      '<section class="clinic-sorriso-site__final" id="agendamento" aria-labelledby="final-title">' +
        '<div><p class="clinic-sorriso-site__eyebrow">Seu próximo passo</p><h2 id="final-title">Dê o primeiro passo para alinhar seu sorriso.</h2><p>Agende sua avaliação' + (place ? " em " + esc(place) : "") + " e cuide do seu sorriso com quem entende.</p>" +
        '<div class="clinic-sorriso-site__final-actions">' + action(contactLabel, contactHref, { icon: contactIcon }) + action("Conhecer tratamentos", "#tratamentos", { cls: "clinic-sorriso-site__action--outline" }) + "</div></div>" +
        '<div class="clinic-sorriso-site__final-photo"><img src="../assets/hero-clinica-sorriso-recorte.webp" alt="" loading="lazy" decoding="async"></div>' +
      "</section>" +
      "</main>" +

      '<footer class="clinic-sorriso-site__footer">' +
        '<div><a class="clinic-sorriso-site__brand" href="#inicio" data-scroll="inicio">' + icon("tooth") + esc(name) + "</a><p>" + esc(cityLine || "Odontologia") + "</p></div>" +
        '<nav aria-label="Links do site"><a href="#tratamentos" data-scroll="tratamentos">Tratamentos</a><a href="#ortodontia" data-scroll="ortodontia">Ortodontia</a><a href="#sobre" data-scroll="sobre">Sobre a clínica</a><a href="#localizacao" data-scroll="localizacao">Localização</a></nav>' +
        "<div>" + (phoneDisplay ? '<a href="' + esc(contactHref) + '" target="_blank" rel="noopener noreferrer">' + esc(phoneDisplay) + "</a>" : "") + "<small>Prévia desenvolvida pela IAdonto · dados públicos do Google</small></div>" +
      "</footer>" +

      (pitch
        ? '<div class="iadonto-pitch" role="region" aria-label="Recado da IAdonto"><div class="iadonto-pitch__inner"><span>Prévia gratuita feita pela IAdonto</span>' +
          '<a href="' + esc(waLink(String(d.whatsappIadonto).replace(/\D/g, ""), "Oi! Vi a prévia do site da " + name + " e quero saber como deixar no ar.")) + '" target="_blank" rel="noopener noreferrer">Quero este site</a>' +
          '<button type="button" aria-label="Fechar recado">' + icon("close") + "</button></div></div>"
        : "") +
      "</div>";

    app.innerHTML = html;
    bind(app.firstChild);
  }

  /* ---------------- interações ---------------- */

  function bind(root) {
    var nav = root.querySelector("#clinic-nav");
    var toggle = root.querySelector(".clinic-sorriso-site__menu-toggle");

    function setMenu(open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.innerHTML = '<span class="visually-hidden">Menu</span>' + icon(open ? "close" : "menu");
    }
    toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });

    root.addEventListener("click", function (e) {
      var link = e.target.closest("[data-scroll]");
      if (link) {
        e.preventDefault();
        setMenu(false);
        var target = document.getElementById(link.getAttribute("data-scroll"));
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      var q = e.target.closest(".clinic-sorriso-site__faq-item button");
      if (q) {
        var item = q.parentNode;
        var open = !item.classList.contains("is-open");
        root.querySelectorAll(".clinic-sorriso-site__faq-item.is-open").forEach(function (other) {
          other.classList.remove("is-open");
          other.querySelector("p").hidden = true;
          var b = other.querySelector("button");
          b.setAttribute("aria-expanded", "false");
          b.querySelector("svg").outerHTML = icon("plus");
        });
        if (open) {
          item.classList.add("is-open");
          item.querySelector("p").hidden = false;
          q.setAttribute("aria-expanded", "true");
          q.querySelector("svg").outerHTML = icon("close");
        }
        return;
      }
      if (e.target.closest(".iadonto-pitch button")) {
        root.querySelector(".iadonto-pitch").remove();
        root.classList.remove("clinic-sorriso-site--with-pitch");
      }
    });
  }
})();
