// スクロールリビール（サイト共通）
// 見出し・カードが14px下から0.7sで静かに現れる（上へスクロールしたときは上から）。兄弟要素は90ms時差。
// - 初期表示領域にある要素はスキップ（チラつき防止）
// - prefers-reduced-motion の場合は何もしない
(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    var SELECTORS = [
        // 見出し（全ページ共通）
        'section h2', '.headline',
        '.sec-eyebrow', '.pain-eyebrow', '.sol-eyebrow', '.loc-eyebrow', '.pt-eyebrow',
        // 洗車LP
        '.pain-card', '.sol-card', '#points .flexbox', '.point .flexbox',
        '.loc-card', '.rkb', '.pcard', '.pfx-card',
        '.step_list li', '.service_list li', '.plan_box', '.plan-perk',
        // トップ
        '.intro-card', '.parts-card', '.step-1', '.step-2', '.step-3',
        // 整備・車検・共通カード
        '.trouble-card', '.service-killer-card', '.rak-item', '.trust-item',
        '.work-card', '.voice-card', '.faq-item', '.accordion-item',
        '.compare-table', '.prof-card', '.sq-card', '.price-cta-card', '.line-demo-step',
        '.cmp-flow-grid',
        '[data-reveal]'
    ];

    // 現れ終わりの transform:translateY(0) は :not(:hover) に限定する。
    // クラスを外すまでの間（下の setTimeout）にマウスが乗ると、各ページの :hover の持ち上げ
    // （.intro-card:hover 等・同じ詳細度）がこの rule に負けて「浮かない」ことがあった（2026-10-06 実測）
    // 2026-12-08：:not(:hover) をやめた。指やマウスが乗ったまま現れると14px下に残り、1.2秒後に跳ね上がっていた
    // （吉永さん「上下逆」）。持ち上げが効かないのは現れている最中の1.2秒だけで、その後はクラスを外すので各ページの :hover が効く。
    var css = '.rv-fade{opacity:0;transform:translateY(14px);transition:opacity .7s ease-out,transform .7s ease-out}' +
        '.rv-fade.rv-from-top{transform:translateY(-14px)}' +
        '.rv-fade.is-in{opacity:1;transform:translateY(0)}';
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    function init() {
        var els = Array.prototype.slice.call(document.querySelectorAll(SELECTORS.join(',')));
        var vh = window.innerHeight;
        var targets = [];
        els.forEach(function (el) {
            var r = el.getBoundingClientRect();
            if (r.top < vh * 0.85) return; // 開いた瞬間に見えている要素は動かさない
            // 隠すときは動かさない（transitionを切ってから付ける）。付けた瞬間にすでに画面に入っていると、
            // いったん下へ沈んで消えてから上がってくるように見えていた（戻る操作・#plan で開いたときなど）
            el.style.transition = 'none';
            el.classList.add('rv-fade');
            targets.push(el);
        });
        if (!targets.length) return;
        void document.body.offsetHeight;
        targets.forEach(function (el) { el.style.transition = ''; });
        var lastY = window.scrollY, scrollingUp = false;
        window.addEventListener('scroll', function () {
            var y = window.scrollY;
            if (y !== lastY) { scrollingUp = y < lastY; lastY = y; }
        }, { passive: true });
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) {
                    var el = e.target;
                    // 上へスクロールして画面の上から入ってきた要素は、上から下りてくる（下から上がると逆向きに見える）
                    if (scrollingUp && e.boundingClientRect.top < (window.innerHeight || vh) / 2) {
                        el.style.transition = 'none';
                        el.classList.add('rv-from-top');
                        void el.offsetHeight;
                        el.style.transition = '';
                    }
                    el.classList.add('is-in');
                    io.unobserve(el);
                    // 現れ終わったらクラスを外す。.rv-fade.is-in の transform:translateY(0) が
                    // 各ページの :hover の持ち上げ（同じ詳細度・後読み）を打ち消し、
                    // 「画面の下にあったカードだけホバーで浮かない」原因になっていた（2026-09-23）
                    // transform の transition が終わった時点で外す（最長でも 1200ms 後）。
                    var done = false;
                    var finish = function () {
                        if (done) return;
                        done = true;
                        el.removeEventListener('transitionend', onEnd);
                        el.classList.remove('rv-fade', 'is-in', 'rv-from-top');
                        el.style.transitionDelay = '';
                    };
                    var onEnd = function (ev) { if (ev.target === el && ev.propertyName === 'transform') finish(); };
                    el.addEventListener('transitionend', onEnd);
                    setTimeout(finish, 1200);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        targets.forEach(function (el) {
            var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) {
                return c.classList.contains('rv-fade');
            });
            var idx = sibs.indexOf(el);
            if (idx > 0) { el.style.transitionDelay = Math.min(idx * 90, 360) + 'ms'; }
            io.observe(el);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
