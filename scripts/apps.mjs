// GitHub 账号：QiaoDing18（个人主页域名不区分大小写，实际为 qiaoding18.github.io）
export const siteOrigin = 'https://qiaoding18.github.io';

// 应用注册表：以后新增子项目，只需在这里加一行
// name = URL 子路径（https://qiaoding18.github.io/<name>/）
// dir  = 子项目目录名（相对 Qsite 根目录）
export const apps = [
  { name: 'qodo', dir: 'QoDo' },
  { name: 'qools', dir: 'Qools' },
  { name: 'qexas', dir: 'Qexas' },
];

// 访问根路径 https://qiaoding18.github.io/ 时默认重定向到哪个应用
export const defaultRedirect = '/qools/';

// 部署目标：GitHub 个人主页仓库（user pages 必须从 main 分支发布）
export const pagesRepo = 'https://github.com/QiaoDing18/QiaoDing18.github.io.git';
export const pagesBranch = 'main';

// 部署提交使用的 GitHub 身份（不影响本机 git config，仅作用于部署产生的提交）
export const gitUser = { name: 'qiaoding18', email: 'tjoe18@126.com' };
