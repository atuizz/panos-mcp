// ==UserScript==
// @name         盘枢 PanOS 伴侣 — 豆瓣 / Bangumi / 猫耳 / TMDB 一搜直达
// @namespace    https://pansu.cc/userscript
// @version      1.0.0
// @description  在豆瓣电影/读书、Bangumi、猫耳FM广播剧与 TMDB 页面右侧浮出盘枢（pansu.cc）存活网盘源数量，一键跳转盘枢目录预览与多网盘检索。
// @author       PanOS Team
// @license      MIT
// @homepageURL  https://pansu.cc
// @supportURL   https://github.com/atuizz/panos-mcp/issues
// @match        https://movie.douban.com/subject/*
// @match        https://book.douban.com/subject/*
// @match        https://bgm.tv/subject/*
// @match        https://bangumi.tv/subject/*
// @match        https://chii.in/subject/*
// @match        https://www.missevan.com/mdrama/*
// @match        https://www.themoviedb.org/movie/*
// @match        https://www.themoviedb.org/tv/*
// @downloadURL  https://pansu.cc/panos-helper.user.js
// @updateURL    https://pansu.cc/panos-helper.user.js
// @connect      pansu.cc
// @grant        GM_xmlhttpRequest
// ==/UserScript==

(function () {
  'use strict';
  const BASE = 'https://pansu.cc';

  function detectQuery() {
    const host = location.hostname;
    const p = location.pathname;
    let m;
    if (host.endsWith('douban.com') && (m = p.match(/^\/subject\/(\d+)/))) {
      const h1 = document.querySelector('#content h1 span[property="v:itemreviewed"], #wrapper h1 span');
      return { param: 'douban_id', val: m[1], title: (h1 && h1.textContent || '').trim() };
    }
    if ((host === 'bgm.tv' || host === 'bangumi.tv' || host === 'chii.in') && (m = p.match(/^\/subject\/(\d+)/))) {
      const h1 = document.querySelector('h1.nameSingle a');
      return { param: 'bgm_id', val: m[1], title: (h1 && h1.textContent || '').trim() };
    }
    if (host === 'www.themoviedb.org' && (m = p.match(/^\/(movie|tv)\/(\d+)/))) {
      const h2 = document.querySelector('section.header h2 a');
      return { param: 'tmdb_id', val: m[1] + ':' + m[2], title: (h2 && h2.textContent || '').trim() };
    }
    if (host === 'www.missevan.com' && p.startsWith('/mdrama/')) {
      const h1 = document.querySelector('h1, .drama-title');
      const raw = (h1 && h1.textContent || document.title || '').replace(/[-_｜|].*$/, '').trim();
      return raw ? { param: 'q', val: raw, title: raw } : null;
    }
    return null;
  }

  function fetchJSON(url) {
    if (typeof GM_xmlhttpRequest === 'function') {
      return new Promise(function (resolve, reject) {
        GM_xmlhttpRequest({
          method: 'GET',
          url: url,
          timeout: 8000,
          onload: function (res) {
            try { resolve(JSON.parse(res.responseText)); } catch (e) { reject(e); }
          },
          onerror: reject,
          ontimeout: reject,
        });
      });
    }
    return fetch(url).then(function (r) { return r.json(); });
  }

  function mountBadge(label, sub, href, ok) {
    const id = 'panos-companion-pill';
    const old = document.getElementById(id);
    if (old) old.remove();
    const a = document.createElement('a');
    a.id = id;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    Object.assign(a.style, {
      position: 'fixed',
      right: '20px',
      bottom: '24px',
      zIndex: '2147483640',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px',
      padding: '9px 14px',
      borderRadius: '10px',
      background: '#ffffff',
      color: '#09090b',
      border: '1px solid #d4d4d8',
      boxShadow: '0 8px 24px rgba(0,0,0,0.10)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif',
      fontSize: '12px',
      fontWeight: '600',
      textDecoration: 'none',
      lineHeight: '1.2',
    });

    const dot = document.createElement('span');
    Object.assign(dot.style, {
      width: '7px',
      height: '7px',
      borderRadius: '9999px',
      background: ok ? '#16a34a' : '#71717a',
      flexShrink: '0',
    });

    const textWrap = document.createElement('span');
    textWrap.textContent = label;
    if (sub) {
      const subEl = document.createElement('span');
      subEl.textContent = ' · ' + sub;
      subEl.style.fontWeight = '400';
      subEl.style.color = '#71717a';
      textWrap.appendChild(subEl);
    }
    const arrow = document.createElement('span');
    arrow.textContent = '↗';
    arrow.style.color = '#3f3f46';

    a.appendChild(dot);
    a.appendChild(textWrap);
    a.appendChild(arrow);
    document.body.appendChild(a);
  }

  const info = detectQuery();
  if (!info) return;

  const qs = new URLSearchParams({ page_size: '1' });
  qs.set(info.param, info.val);
  const searchFallback = BASE + '/?q=' + encodeURIComponent(info.title || info.val);

  fetchJSON(BASE + '/api/v1/search?' + qs.toString())
    .then(function (data) {
      const total = Number(data && data.total) || 0;
      const ent = data && data.featured_entity;
      const target = ent && ent.work_key ? BASE + '/e/' + encodeURIComponent(ent.work_key) : searchFallback;
      if (total > 0) {
        const plats = (ent && Array.isArray(ent.platforms) ? ent.platforms.slice(0, 3).join('/') : '');
        mountBadge('盘枢 ' + total + ' 条存活源', plats || '查看目录秒存', target, true);
      } else if (info.title) {
        mountBadge('盘枢搜全网', info.title.slice(0, 12), searchFallback, false);
      }
    })
    .catch(function () {
      if (info.title) mountBadge('盘枢直达检索', info.title.slice(0, 12), searchFallback, false);
    });
})();
