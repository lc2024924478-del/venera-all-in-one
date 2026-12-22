/** @type {import('./_venera_.js')} */

// 绅士漫画 (WNACG)
// 发布页: https://wnacglink.com/ (备用 wnacglink.net), 2026-12-22 实測线路:
//   www.wnacg.site / www.wnacg.buzz / www.cloudwn.shop / www.wnmanga.shop
//   www.wnbooks.shop / www.wndoujin.shop / www.wnacghub.shop / www.wnadult.shop
//   另主域名 www.wnacg.com / www.wnacg.ru 同样可用, 一并内置兜底。
// 站点路径 (均已实測):
//   最新/分类: /albums.html, /albums-index-cate-{id}.html,
//              翻页 /albums-index-page-{n}[-cate-{id}].html, 每页 20 条
//   标签:      /albums-index-tag-{tag}.html, 翻页 /albums-index-page-{n}-tag-{tag}.html
//   排行:      /albums-favorite_ranking-type-{day|week|month|year}.html,
//              翻页 /albums-favorite_ranking-page-{n}-type-{type}.html
//   搜索:      /search/?q=&m=&syn=yes&f=_all&s={create_time_DESC|heat_day_DESC|
//              heat_week_DESC|heat_month_DESC|heat_year_DESC}&p={n}, 每页 24 条
//   详情:      /photos-index-aid-{aid}.html (合集有 #sr_pub + a[data-chid] 章节)
//   图片:      /photos-item-aid-{aid}.html 的 page_url 数组 (带 verify 签名),
//              备用 /photos-gallery-aid-{aid}.html 的 imglist; 明文 WebP/JPEG,
//              但图片 CDN 拒绝 curl 默认 UA, 必须带浏览器 UA (見 onImageLoad)。
//   评论:      /comment-index[-page-{n}]-aid-{aid}.html;
//              发评 POST /?ctl=comment&act=post&aid={aid} (aid/pid/content)
//   登录:      POST /users-check_login.html, 现在有滑块验證, 源内账密登录会被
//              站点要求先完成滑块; 收藏接口沿用站点原路径, 未登录報 Login expired。

class Wnacg extends ComicSource {
    name = "绅士漫画"

    key = "wnacg"

    version = "1.1.1"

    minAppVersion = "1.4.0"

    url = "https://raw.githubusercontent.com/lc2024924478-del/venera-all-in-one/main/wnacg.js"

    // 必须用桌面 UA: 移動 UA 会拿到移動版页面 (结構完全不同, 无 gallary_item)
    static UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

    // 发布页 wnacglink.com 2026-12-22 列出的全部线路 + 主域名, 均已实測可打开列表页
    static MIRRORS = [
        "https://www.wnacg.site",
        "https://www.wnacg.buzz",
        "https://www.cloudwn.shop",
        "https://www.wnmanga.shop",
        "https://www.wnbooks.shop",
        "https://www.wndoujin.shop",
        "https://www.wnacghub.shop",
        "https://www.wnadult.shop",
        "https://www.wnacg.com",
        "https://www.wnacg.ru",
    ]

    static PUBLISH_PAGES = [
        "https://wnacglink.com/",
        "https://wnacglink.net/",
    ]

    // [路径, 标签]; 韩漫 cate-19 已 404 下线, 不再收录; AI图集 cate-37 为新增
    static CATEGORIES = [
        ["/albums.html", "最新更新"],
        ["/albums-index-cate-5.html", "同人志"],
        ["/albums-index-cate-1.html", "同人志·汉化"],
        ["/albums-index-cate-12.html", "同人志·日语"],
        ["/albums-index-cate-16.html", "同人志·English"],
        ["/albums-index-cate-2.html", "CG画集"],
        ["/albums-index-cate-37.html", "AI图集"],
        ["/albums-index-cate-22.html", "3D漫画"],
        ["/albums-index-cate-3.html", "Cosplay"],
        ["/albums-index-cate-6.html", "单行本"],
        ["/albums-index-cate-9.html", "单行本·汉化"],
        ["/albums-index-cate-13.html", "单行本·日语"],
        ["/albums-index-cate-17.html", "单行本·English"],
        ["/albums-index-cate-7.html", "杂志&短篇"],
        ["/albums-index-cate-10.html", "杂志·汉化"],
        ["/albums-index-cate-14.html", "杂志·日语"],
        ["/albums-index-cate-18.html", "杂志·English"],
    ]

    normalizeUrl(value) {
        let text = String(value || "").trim()
        if (!text) return ""
        text = text.replace(/\/+$/, "")
        if (!/^https?:\/\//i.test(text)) text = "https://" + text
        return text
    }

    configuredDomain() {
        let custom = this.normalizeUrl(this.loadSetting("customDomain"))
        if (custom) return custom
        let picked = this.normalizeUrl(this.loadData("picked_domain"))
        if (picked) return picked
        let selected = this.normalizeUrl(this.loadSetting("domain"))
        if (selected) return selected
        return Wnacg.MIRRORS[0]
    }

    get ua() {
        let u = this.loadSetting("ua")
        return (u && String(u).trim() !== "") ? String(u).trim() : Wnacg.UA
    }

    // 实際使用的域名: 優先上次自動切換命中的鏡像
    get baseUrl() {
        let configured = this.configuredDomain()
        let override = this.normalizeUrl(this.loadData("api_domain"))
        let overrideFor = this.normalizeUrl(this.loadData("api_override_for"))
        if (override && overrideFor === configured) return override
        return configured
    }

    headersFor(base, extra) {
        let headers = {
            "User-Agent": this.ua,
            "Referer": base + "/",
            "Accept": "text/html,application/xhtml+xml,application/json,*/*",
            "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8",
        }
        if (extra) {
            for (let k in extra) headers[k] = extra[k]
        }
        return headers
    }

    // 带鏡像自動切換的请求: 当前域名打不开/返回的不是本站页面时依次換下一个,
    // 命中的域名存 loadData 複用。marker 为响应体必须包含的特征串 (可选)。
    async request(method, path, payload, marker) {
        let bases = []
        let push = (v) => {
            let b = this.normalizeUrl(v)
            if (b && bases.indexOf(b) < 0) bases.push(b)
        }
        push(this.baseUrl)
        push(this.configuredDomain())
        Wnacg.MIRRORS.forEach(push)
        let lastErr = null
        for (let base of bases) {
            let headers = this.headersFor(base)
            if (method === "POST") headers["Content-Type"] = "application/x-www-form-urlencoded"
            let res
            try {
                if (method === "POST") res = await Network.post(base + path, headers, payload)
                else res = await Network.get(base + path, headers)
            } catch (e) {
                lastErr = e
                continue
            }
            let body = String((res && res.body) || "")
            let ok = res && res.status === 200 && body.length > 0 &&
                (!marker || body.indexOf(marker) >= 0)
            if (!ok) {
                lastErr = `请求失败 ${res ? res.status : "?"} ${path}`
                continue
            }
            let configured = this.configuredDomain()
            if (base === configured) {
                this.deleteData("api_domain")
                this.deleteData("api_override_for")
            } else {
                this.saveData("api_domain", base)
                this.saveData("api_override_for", configured)
            }
            return { body: body, base: base }
        }
        throw lastErr || "所有域名都打不开, 请在源设置里从发布页切換域名"
    }

    async getHtml(path, marker) {
        let r = await this.request("GET", path, null, marker || "紳士漫畫")
        return r.body
    }

    init() {
        if (this.account) {
            this.account.registerWebsite = this.configuredDomain() + "/users-reg.html"
        }
    }

    comicIdOf(urlOrId) {
        let text = String(urlOrId || "")
        let m = text.match(/-aid-(\d+)/)
        if (m) return m[1]
        let d = text.match(/(\d+)/)
        return d ? d[1] : text
    }

    decodeEntities(text) {
        return String(text || "")
            .replace(/&#x([0-9a-fA-F]+);/g, (s, h) => String.fromCodePoint(parseInt(h, 16)))
            .replace(/&#(\d+);/g, (s, n) => String.fromCodePoint(Number(n)))
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
            .replace(/&nbsp;/g, " ")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&amp;/g, "&")
    }

    stripTags(html) {
        let text = String(html || "")
            .replace(/<!--[\s\S]*?-->/g, " ")
            .replace(/<script[\s\S]*?<\/script>/gi, " ")
            .replace(/<style[\s\S]*?<\/style>/gi, " ")
            .replace(/<br\s*\/?>/gi, "\n")
            .replace(/<[^>]+>/g, " ")
        return this.decodeEntities(text).replace(/[ \t]+/g, " ").trim()
    }

    // 站点图片地址形態很多: //host/..., ////host/..., http://host/..., 相对路径
    absUrl(url, base) {
        let u = this.decodeEntities(String(url || "").trim())
        if (!u) return ""
        u = u.replace(/\\\//g, "/")
        if (/^https?:\/\//i.test(u)) return u.replace(/^http:\/\//i, "https://")
        if (u.indexOf("//") === 0) return "https://" + u.replace(/^\/+/, "")
        if (u.charAt(0) === "/") return (base || this.baseUrl) + u
        return (base || this.baseUrl) + "/" + u
    }

    // 列表页条目: <li class="li gallary_item"> ... </li>
    parseList(html) {
        let comics = []
        let seen = {}
        let re = /<li class="li gallary_item">([\s\S]*?)<\/li>/g
        let m
        while ((m = re.exec(html))) {
            let block = m[1]
            let idMatch = block.match(/photos-index-aid-(\d+)\.html/)
            if (!idMatch || seen[idMatch[1]]) continue
            seen[idMatch[1]] = true
            let title = ""
            let titleMatch = block.match(/<div class="title">\s*<a[^>]*title="([^"]*)"/) ||
                block.match(/<a[^>]*title="([^"]*)"[^>]*>\s*<img/)
            if (titleMatch) title = this.decodeEntities(titleMatch[1]).trim()
            if (!title) {
                let textMatch = block.match(/<div class="title">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/)
                if (textMatch) title = this.stripTags(textMatch[1])
            }
            let imgMatch = block.match(/<img[^>]*src="([^"]+)"/)
            let infoMatch = block.match(/<div class="info_col">([\s\S]*?)<\/div>/)
            comics.push(new Comic({
                id: idMatch[1],
                title: title,
                cover: imgMatch ? this.absUrl(imgMatch[1]) : "",
                description: infoMatch ? this.stripTags(infoMatch[1]) : "",
            }))
        }
        return comics
    }

    maxPageOf(html, fallback) {
        let max = fallback || 1
        let re = /-page-(\d+)-/g
        let m
        while ((m = re.exec(html))) {
            let n = Number(m[1])
            if (n > max) max = n
        }
        return max
    }

    // /albums.html -> /albums-index-page-{n}.html
    // /albums-index-cate-1.html -> /albums-index-page-{n}-cate-1.html
    pagedAlbumsPath(path, page) {
        if (!page || page <= 1) return path
        if (path.indexOf("/albums-index-") === 0) {
            return path.replace("/albums-index-", `/albums-index-page-${page}-`)
        }
        if (path === "/albums.html") return `/albums-index-page-${page}.html`
        return path
    }

    async loadListPath(path, page) {
        let html = await this.getHtml(this.pagedAlbumsPath(path, page))
        return {
            comics: this.parseList(html),
            maxPage: this.maxPageOf(html, page || 1),
        }
    }

    // ---------- 账號 ----------
    // 站点登录现在有滑块验證, 账密直登会被要求先完成滑块; 这里如实把站点
    // 原文抛出来, 不做任何验證绕过。登录成功后收藏接口靠 cookie 工作。
    account = {
        login: async (account, pwd) => {
            let username = String(account || "").trim()
            let password = String(pwd || "")
            if (!username || !password) throw "请輸入账號和密碼"
            let r = await this.request("POST", "/users-check_login.html",
                `normal=1&login_name=${encodeURIComponent(username)}` +
                `&login_pass=${encodeURIComponent(password)}&remember_pass=1`)
            let data = null
            try { data = JSON.parse(r.body) } catch (e) {}
            let msg = this.stripTags((data && data.html) || r.body)
            if (data && data.ret && /登錄成功|登录成功/.test(msg)) {
                this.saveData("logged_in_user", username)
                return username
            }
            if (/滑塊|滑块|驗證|验证/.test(msg)) {
                throw "站点登录需要滑块验證, 源内无法完成; 请先在浏览器登录站点, 或稍后再試"
            }
            throw msg || "登录失败"
        },
        logout: () => {
            this.deleteData("logged_in_user")
            try {
                Network.deleteCookies(this.baseUrl + "/")
            } catch (e) {}
        },
        registerWebsite: "https://www.wnacg.site/users-reg.html",
    }

    checkLoginHtml(html) {
        if (/您沒有權限，需要登錄|您没有权限，需要登录|請先登入|请先登入/.test(html) ||
            /<form[^>]*id="login_form"/.test(html)) {
            throw "Login expired"
        }
    }

    // ---------- 收藏 (需登录, 接口沿用站点原路径) ----------
    favorites = {
        multiFolder: true,
        isOldToNewSort: true,
        addOrDelFavorite: async (comicId, folderId, isAdding, favoriteId) => {
            let id = this.comicIdOf(comicId)
            let r
            if (isAdding) {
                r = await this.request("POST", `/users-save_fav-id-${id}.html`,
                    `favc_id=${encodeURIComponent(folderId || "0")}`)
            } else {
                let fid = favoriteId || id
                r = await this.request("GET",
                    `/users-fav_del-id-${fid}.html?ajax=true&_t=${Math.random()}`)
            }
            this.checkLoginHtml(r.body)
            let data = null
            try { data = JSON.parse(r.body) } catch (e) {}
            if (data && data.ret === false) {
                throw this.stripTags(data.html || "") || "收藏操作失败"
            }
            return "ok"
        },
        loadFolders: async (comicId) => {
            let id = comicId ? this.comicIdOf(comicId) : "210814"
            let r = await this.request("GET", `/users-addfav-id-${id}.html`)
            this.checkLoginHtml(r.body)
            let folders = {}
            let re = /<option[^>]*value="([^"]*)"[^>]*>([\s\S]*?)<\/option>/g
            let m
            while ((m = re.exec(r.body))) {
                if (m[1] === "") continue
                folders[m[1]] = this.stripTags(m[2])
            }
            if (Object.keys(folders).length === 0) folders["0"] = "默认收藏夹"
            return { folders: folders, favorited: [] }
        },
        addFolder: async (name) => {
            let r = await this.request("POST", "/users-favc_save-id.html",
                `favc_name=${encodeURIComponent(name)}`)
            this.checkLoginHtml(r.body)
            return "ok"
        },
        deleteFolder: async (folderId) => {
            let r = await this.request("GET",
                `/users-favclass_del-id-${encodeURIComponent(folderId)}.html?ajax=true&_t=${Math.random()}`)
            this.checkLoginHtml(r.body)
            return "ok"
        },
        loadComics: async (page, folder) => {
            let folderId = (folder === null || folder === undefined || folder === "") ? "0" : String(folder)
            let r = await this.request("GET",
                `/users-users_fav-page-${page || 1}-c-${encodeURIComponent(folderId)}.html`)
            this.checkLoginHtml(r.body)
            let comics = []
            let blocks = r.body.split(/<div class="asTB"/).slice(1)
            for (let block of blocks) {
                let idMatch = block.match(/photos-index-aid-(\d+)\.html/)
                if (!idMatch) continue
                let nameMatch = block.match(/<p class="l_title">\s*<a[^>]*>([\s\S]*?)<\/a>/)
                let imgMatch = block.match(/<img[^>]*src="([^"]+)"/)
                let favMatch = block.match(/fav_del-id-(\d+)/) || block.match(/del-id-(\d+)/)
                comics.push(new Comic({
                    id: idMatch[1],
                    title: nameMatch ? this.stripTags(nameMatch[1]) : "",
                    cover: imgMatch ? this.absUrl(imgMatch[1], r.base) : "",
                    favoriteId: favMatch ? favMatch[1] : undefined,
                }))
            }
            return {
                comics: comics,
                maxPage: this.maxPageOf(r.body, page || 1),
            }
        },
    }

    // ---------- 发现 / 分类 / 排行 / 搜索 ----------
    explore = [
        {
            title: "绅士漫画",
            type: "multiPartPage",
            load: async (page) => {
                if (page !== null && page !== undefined && page !== 1) return []
                let jobs = [
                    { title: "最新更新", path: "/albums.html" },
                    { title: "本周收藏排行", ranking: "week" },
                    { title: "同人志·汉化", path: "/albums-index-cate-1.html" },
                    { title: "单行本·汉化", path: "/albums-index-cate-9.html" },
                    { title: "杂志·汉化", path: "/albums-index-cate-10.html" },
                ]
                let parts = []
                for (let job of jobs) {
                    try {
                        let comics
                        if (job.ranking) {
                            comics = (await this.loadRanking(job.ranking, 1)).comics
                        } else {
                            comics = (await this.loadListPath(job.path, 1)).comics
                        }
                        if (comics.length > 0) {
                            parts.push({
                                title: job.title,
                                comics: comics,
                                viewMore: job.ranking ? undefined : {
                                    page: "category",
                                    attributes: { category: job.path, param: job.title },
                                },
                            })
                        }
                    } catch (e) {}
                }
                if (parts.length === 0) throw "首页加载失败, 请檢查網絡后重試"
                return parts
            },
        },
    ]

    category = {
        title: "绅士漫画",
        parts: [
            {
                name: "分类",
                type: "fixed",
                categories: Wnacg.CATEGORIES.map(([path, label]) => ({
                    label: label,
                    target: {
                        page: "category",
                        attributes: { category: path, param: label },
                    },
                })),
            },
        ],
        enableRankingPage: true,
    }

    async loadRanking(type, page) {
        let path = (!page || page <= 1)
            ? `/albums-favorite_ranking-type-${type}.html`
            : `/albums-favorite_ranking-page-${page}-type-${type}.html`
        let html = await this.getHtml(path)
        return {
            comics: this.parseList(html),
            maxPage: this.maxPageOf(html, page || 1),
        }
    }

    categoryComics = {
        load: async (category, param, options, page) => {
            let cat = String(category || "/albums.html")
            if (cat.indexOf("tag:") === 0) {
                let tag = cat.slice(4)
                let path = (!page || page <= 1)
                    ? `/albums-index-tag-${encodeURIComponent(tag)}.html`
                    : `/albums-index-page-${page}-tag-${encodeURIComponent(tag)}.html`
                let html = await this.getHtml(path)
                return {
                    comics: this.parseList(html),
                    maxPage: this.maxPageOf(html, page || 1),
                }
            }
            return await this.loadListPath(cat, page || 1)
        },
        optionList: [],
        ranking: {
            options: [
                "day-今日",
                "week-本周",
                "month-本月",
                "year-今年",
            ],
            load: async (option, page) => {
                return await this.loadRanking(option || "week", page || 1)
            },
        },
    }

    search = {
        load: async (keyword, options, page) => {
            let text = String(keyword || "").trim()
            if (!text) return { comics: [], maxPage: 1 }
            let sort = (options && options[0]) ? String(options[0]) : "create_time_DESC"
            let p = page || 1
            let path = `/search/?q=${encodeURIComponent(text)}&m=&syn=yes&f=_all` +
                `&s=${encodeURIComponent(sort)}&p=${p}`
            let html = await this.getHtml(path)
            let comics = this.parseList(html)
            let totalMatch = html.match(/大約有\s*<b>([\d,]+)<\/b>/) ||
                html.match(/大约有\s*<b>([\d,]+)<\/b>/)
            let maxPage
            if (totalMatch) {
                let total = Number(totalMatch[1].replace(/,/g, ""))
                maxPage = Math.max(1, Math.ceil(total / 24))
            } else {
                maxPage = comics.length >= 24 ? p + 1 : p
            }
            return { comics: comics, maxPage: maxPage }
        },
        optionList: [
            {
                label: "排序",
                options: [
                    "create_time_DESC-最新",
                    "heat_day_DESC-今日热门",
                    "heat_week_DESC-本周热门",
                    "heat_month_DESC-本月热门",
                    "heat_year_DESC-今年热门",
                ],
            },
        ],
    }

    // ---------- 详情 / 章节 / 图片 / 评论 ----------
    comic = {
        loadInfo: async (id) => {
            let comicId = this.comicIdOf(id)
            let r = await this.request("GET",
                `/photos-index-page-1-aid-${comicId}.html?order=asc&mode=list`)
            let html = r.body

            let title = ""
            let titleMatch = html.match(/<div id="bodywrap" class="userwrap">\s*<h2>([\s\S]*?)<\/h2>/) ||
                html.match(/<title>([\s\S]*?)<\/title>/)
            if (titleMatch) {
                title = this.stripTags(titleMatch[1])
                    .replace(/\s*-\s*紳士漫畫.*$/, "").trim()
            }
            if (!title) throw "漫画不存在或已被下架"

            let cover = ""
            let coverMatch = html.match(/uwthumb">\s*<img[^>]*src="([^"]+)"/)
            if (coverMatch) cover = this.absUrl(coverMatch[1], r.base)

            let labels = []
            let labelRe = /<div class="asTBcell uwconn">([\s\S]*?)<\/div>\s*<div class="asTBcell uwuinfo">/
            let connMatch = html.match(labelRe)
            let conn = connMatch ? connMatch[1] : html
            let lm
            let labelPattern = /<label[^>]*>([\s\S]*?)<\/label>/g
            while ((lm = labelPattern.exec(conn))) {
                labels.push(this.stripTags(lm[1]))
            }
            let labelValue = (prefix) => {
                for (let label of labels) {
                    if (label.indexOf(prefix) === 0) {
                        return label.slice(prefix.length).replace(/^[:：]\s*/, "").trim()
                    }
                }
                return ""
            }

            let tags = {}
            let category = labelValue("分類")
            if (category) {
                // 分类值是站点原文(繁体), 显示时换成简体
                let simp = (s) => s.replace(/誌/g, "志").replace(/畫/g, "画")
                    .replace(/漢/g, "汉").replace(/語/g, "语").replace(/單/g, "单")
                    .replace(/雜/g, "杂").replace(/圖/g, "图").replace(/寫/g, "写")
                    .replace(/真/g, "真")
                tags["分类"] = category.split(/[/／]/)
                    .map(s => simp(s.trim())).filter(s => s)
            }
            let pageCount = labelValue("頁數")
            if (pageCount) tags["页数"] = [pageCount]
            let favCount = labelValue("收藏")
            if (favCount) tags["收藏"] = [favCount]
            let tagNames = []
            let tagRe = /<a class="tagshow"[^>]*>([\s\S]*?)<\/a>/g
            let tm
            while ((tm = tagRe.exec(conn))) {
                let name = this.stripTags(tm[1])
                if (name && tagNames.indexOf(name) < 0) tagNames.push(name)
            }
            if (tagNames.length > 0) tags["标签"] = tagNames

            let description = ""
            let descMatch = conn.match(/簡介[:：]([\s\S]*?)<\/p>/)
            if (descMatch) description = this.stripTags(descMatch[1])

            let uploader = ""
            let uploaderMatch = html.match(/albums-user-uid-\d+\.html">[\s\S]*?<p>([\s\S]*?)<\/p>/)
            if (uploaderMatch) uploader = this.stripTags(uploaderMatch[1])

            let updateTime = ""
            let timeMatch = html.match(/上傳於(\d{4}-\d{2}-\d{2})/)
            if (timeMatch) updateTime = timeMatch[1]

            // 相似标签推薦: ar_item 卡片
            let recommend = []
            let recRe = /<a class="ar_item" href="\/photos-index-aid-(\d+)\.html"[^>]*>([\s\S]*?)<\/a>/g
            let rm
            while ((rm = recRe.exec(html))) {
                let img = rm[2].match(/<img[^>]*src="([^"]+)"/)
                let name = rm[2].match(/ar_title[^>]*>([\s\S]*?)<\/div>/)
                recommend.push(new Comic({
                    id: rm[1],
                    title: name ? this.stripTags(name[1]) : "",
                    cover: img ? this.absUrl(img[1], r.base) : "",
                }))
            }

            // 合集: 有 #sr_pub 时章节是 a[data-chid], 需翻完目录页
            let chapters = undefined
            if (html.indexOf('id="sr_pub"') >= 0) {
                chapters = new Map()
                let pageHtml = html
                let page = 1
                let maxPage = this.maxPageOf(pageHtml, 1)
                while (true) {
                    let chRe = /<a[^>]*data-chid="(\d+)"[^>]*>([\s\S]*?)<\/a>/g
                    let cm
                    while ((cm = chRe.exec(pageHtml))) {
                        if (!chapters.has(cm[1])) {
                            chapters.set(cm[1], this.stripTags(cm[2]) || cm[1])
                        }
                    }
                    if (page >= maxPage) break
                    page++
                    let next = await this.request("GET",
                        `/photos-index-page-${page}-aid-${comicId}.html?order=asc&mode=list`)
                    pageHtml = next.body
                    maxPage = Math.max(maxPage, this.maxPageOf(pageHtml, page))
                }
                if (chapters.size === 0) chapters = undefined
            }

            return new ComicDetails({
                title: title,
                subTitle: uploader,
                cover: cover,
                description: description,
                tags: tags,
                chapters: chapters,
                updateTime: updateTime,
                recommend: recommend,
                url: `${r.base}/photos-index-aid-${comicId}.html`,
            })
        },

        loadThumbnails: async (id, next) => {
            let comicId = this.comicIdOf(id)
            let page = next ? Number(next) : 1
            let r = await this.request("GET",
                `/photos-index-page-${page}-aid-${comicId}.html`)
            if (r.body.indexOf('id="sr_pub"') >= 0) {
                return { thumbnails: [], next: null }
            }
            let thumbnails = []
            let seen = {}
            let re = /<div class="pic_box tb">\s*<a[^>]*>\s*<img[^>]*src="([^"]+)"/g
            let m
            while ((m = re.exec(r.body))) {
                let url = this.absUrl(m[1], r.base)
                if (!seen[url]) {
                    seen[url] = true
                    thumbnails.push(url)
                }
            }
            let maxPage = this.maxPageOf(r.body, page)
            return {
                thumbnails: thumbnails,
                next: page < maxPage ? String(page + 1) : null,
            }
        },

        loadEp: async (comicId, epId) => {
            let aid = this.comicIdOf(epId || comicId)
            let images = []
            let seen = {}
            let collect = (html) => {
                let re = /https?:\\?\/\\?\/[a-zA-Z0-9.-]+\/data\/[^"'\\ ]+/g
                let m
                while ((m = re.exec(html))) {
                    let url = this.absUrl(m[0])
                    if (!seen[url]) {
                        seen[url] = true
                        images.push(url)
                    }
                }
            }
            try {
                let r = await this.request("GET", `/photos-item-aid-${aid}.html`,
                    null, "page_url")
                collect(r.body)
            } catch (e) {}
            if (images.length === 0) {
                let r = await this.request("GET", `/photos-gallery-aid-${aid}.html`,
                    null, "imglist")
                let re = /\/\/[a-zA-Z0-9.-]+\/data\/[^"'\\ ]+/g
                let m
                while ((m = re.exec(r.body))) {
                    let url = this.absUrl(m[0])
                    if (!seen[url]) {
                        seen[url] = true
                        images.push(url)
                    }
                }
            }
            if (images.length === 0) throw "本章节暂无图片"
            return { images: images }
        },

        // 图片 CDN 拒绝非浏览器 UA, 必须带 UA + Referer; 图片本身是明文
        onImageLoad: (url, comicId, epId) => {
            return {
                url: url,
                headers: {
                    "User-Agent": this.ua,
                    "Referer": this.baseUrl + "/",
                },
            }
        },

        onThumbnailLoad: (url) => {
            return {
                url: url,
                headers: {
                    "User-Agent": this.ua,
                    "Referer": this.baseUrl + "/",
                },
            }
        },

        onClickTag: (namespace, tag) => {
            return { action: "search", keyword: tag }
        },

        loadComments: async (comicId, subId, page, replyTo) => {
            let id = this.comicIdOf(comicId)
            let p = page || 1
            let path = p <= 1
                ? `/comment-index-aid-${id}.html`
                : `/comment-index-page-${p}-aid-${id}.html`
            let r = await this.request("GET", path)
            let comments = []
            let blocks = r.body.split(/<div class="plItem"/).slice(1)
            for (let block of blocks) {
                let idMatch = block.match(/data-id="(\d+)"/)
                let nameMatch = block.match(/<span class="plName">([\s\S]*?)<\/span>/)
                let timeMatch = block.match(/<span class="plTime">([\s\S]*?)<\/span>/)
                let textMatch = block.match(/<div class="plText">([\s\S]*?)<\/div>/)
                let avatarMatch = block.match(/<img class="plAv" src="([^"]+)"/)
                let replyCount = (block.match(/class="plRe"/g) || []).length
                comments.push(new Comment({
                    userName: nameMatch ? this.stripTags(nameMatch[1]) : "匿名",
                    avatar: avatarMatch ? this.absUrl(avatarMatch[1], r.base) : "",
                    content: textMatch ? this.stripTags(textMatch[1]) : "",
                    time: timeMatch ? this.stripTags(timeMatch[1]) : "",
                    replyCount: replyCount,
                    id: idMatch ? idMatch[1] : null,
                }))
            }
            let totalMatch = r.body.match(/全部評論\s*\((\d+)\)/)
            let maxPage = totalMatch
                ? Math.max(1, Math.ceil(Number(totalMatch[1]) / 10))
                : (comments.length >= 10 ? p + 1 : p)
            return { comments: comments, maxPage: maxPage }
        },

        sendComment: async (comicId, subId, content, replyTo) => {
            let id = this.comicIdOf(comicId)
            let r = await this.request("POST",
                `/?ctl=comment&act=post&aid=${id}`,
                `aid=${encodeURIComponent(id)}` +
                `&pid=${encodeURIComponent(replyTo || "0")}` +
                `&content=${encodeURIComponent(String(content || ""))}`)
            let data = null
            try { data = JSON.parse(r.body) } catch (e) {}
            if (data && data.ok) return "ok"
            let msg = (data && (data.msg || data.html)) || ""
            if (/登入|登錄|登录/.test(msg)) throw "Login expired"
            throw this.stripTags(msg) || "发表评论失败"
        },

        link: {
            domains: [
                "www.wnacg.site", "wnacg.site",
                "www.wnacg.buzz", "wnacg.buzz",
                "www.cloudwn.shop", "cloudwn.shop",
                "www.wnmanga.shop", "wnmanga.shop",
                "www.wnbooks.shop", "wnbooks.shop",
                "www.wndoujin.shop", "wndoujin.shop",
                "www.wnacghub.shop", "wnacghub.shop",
                "www.wnadult.shop", "wnadult.shop",
                "www.wnacg.com", "wnacg.com",
                "www.wnacg.ru", "wnacg.ru",
            ],
            linkToId: (url) => {
                let m = String(url).match(/-aid-(\d+)/)
                return m ? m[1] : null
            },
        },
    }

    settings = {
        domain: {
            title: "站点域名",
            type: "select",
            options: Wnacg.MIRRORS.map(u => ({
                value: u,
                text: u.replace(/^https?:\/\//, ""),
            })),
            default: "https://www.wnacg.site",
        },
        pickDomain: {
            title: "从发布页切換域名 (wnacglink.com)",
            type: "callback",
            buttonText: "打开域名列表",
            callback: async () => {
                let loadingId = UI.showLoading()
                let domains = Wnacg.MIRRORS.slice()
                try {
                    let found = []
                    for (let page of Wnacg.PUBLISH_PAGES) {
                        try {
                            let res = await Network.get(page, { "User-Agent": this.ua })
                            if (res.status !== 200 || !res.body) continue
                            let re = /https?:\/\/([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g
                            let match
                            while ((match = re.exec(res.body))) {
                                let host = match[1].toLowerCase()
                                // 只收发布页列出的站点线路, 排除发布页本身/
                                // App 下载/Telegram/图片 CDN 等无关域名
                                if (host.indexOf("wn") < 0) continue
                                if (/wnacglink|wnimg|wnbbs/.test(host)) continue
                                let url = "https://" + host
                                if (found.indexOf(url) < 0) found.push(url)
                            }
                            if (found.length > 0) break
                        } catch (e) {}
                    }
                    if (found.length > 0) {
                        domains = found
                        for (let u of Wnacg.MIRRORS) {
                            if (domains.indexOf(u) < 0) domains.push(u)
                        }
                    }
                } catch (e) {
                    UI.showMessage("发布页打不开, 先用内置域名")
                } finally {
                    UI.cancelLoading(loadingId)
                }
                let labels = ["跟随上面的下拉框"].concat(
                    domains.map(d => d.replace(/^https?:\/\//, "")))
                let current = this.normalizeUrl(this.loadData("picked_domain"))
                let index = 0
                if (current) {
                    let at = domains.indexOf(current)
                    if (at >= 0) index = at + 1
                }
                let selected = await UI.showSelectDialog("选擇绅士漫画域名", labels, index)
                if (selected === null || selected === undefined) return
                if (selected === 0) {
                    this.deleteData("picked_domain")
                    this.deleteData("api_domain")
                    this.deleteData("api_override_for")
                    UI.showMessage("已改回使用下拉框的域名")
                    return
                }
                let chosen = domains[selected - 1]
                this.saveData("picked_domain", chosen)
                this.deleteData("api_domain")
                this.deleteData("api_override_for")
                if (this.normalizeUrl(this.loadSetting("customDomain"))) {
                    UI.showMessage(`已记住 ${chosen}, 但自定义域名不为空, 清空后才生效`)
                } else {
                    UI.showMessage(`已切換到 ${chosen}`)
                }
            },
        },
        customDomain: {
            title: "自定义域名 (填写后最優先, 留空忽略)",
            type: "input",
            validator: null,
            default: "",
        },
        ua: {
            title: "User-Agent (留空用内置)",
            type: "input",
            validator: null,
            default: "",
        },
    }

    translation = {
        "zh_CN": {
            "站点域名": "站点域名",
            "从发布页切換域名 (wnacglink.com)": "从发布页切换域名 (wnacglink.com)",
            "打开域名列表": "打开域名列表",
            "自定义域名 (填写后最優先, 留空忽略)": "自定义域名 (填写后最优先, 留空忽略)",
            "User-Agent (留空用内置)": "User-Agent (留空用内置)",
        },
        "zh_TW": {},
        "en": {},
    }
}
