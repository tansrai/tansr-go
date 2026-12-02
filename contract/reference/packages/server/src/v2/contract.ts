/**
 * doc/98 — /v2 Agent 会话服务契约 v1(P0 冻结件)的 monorepo 侧 schema 持份。
 *
 * 持份纪律(doc/98 头注,doc/89 同律):本文件与 doc/98 同笔冻结;
 * tansr-android 侧 kotlinx.serialization 持份(P1 卡 A1-1)落仓时与本文件
 * 逐项对表(常量+字段名+类型+约束)。改动恒双仓同笔 + doc/98 §十增笔登记;
 * 破坏性改动恒 bump 前缀(/v3),恒不在 v2 内破。
 *
 * 本文件恒纯声明(zod + 类型 + 常量),不含任何运行时服务逻辑。
 */
import { z } from 'zod';
import { IRToolContentSchema, IRMessageSchema, SessionLabelsSchema } from '@tansr/protocol';
import type { TerminalReason, ToolResultArtifactV1 } from '@tansr/protocol';
import type { ApplicationPromptInfo, AppBundlePlatformModels, SessionContextState } from '@tansr/sdk';

/** 契约版本锚(双仓同名常量对表;doc/98 头注) */
export const AGENT_SESSION_CONTRACT_VERSION = 'v1';

/** MEDIA-03 / contract-v0.28：history 的 tool_result.artifact 原值透传。
 * 此类型仅描述当前可呈现版本；未知或无效扩展保留在 IR，不导致整条消息丢弃。
 * 不进入模型消息。客户端恢复后使用独立 artifactUnavailable 标记预览缺失。
 */
export type V2HistoryToolArtifact = ToolResultArtifactV1;

// ———————————————————————— 冻结数值表(doc/98 §四/§六) ————————————————————————

export const V2_LIMITS = {
  /** clientTools 申报数帽(每会话) */
  maxClientTools: 32,
  /** 工具描述字符帽 */
  toolDescriptionMaxChars: 2048,
  /** parameters 参数表序列化字节帽(注入面定界) */
  toolParametersMaxBytes: 32_768,
  /** parameters 嵌套深度帽 */
  toolParametersMaxDepth: 8,
  /** 远程工具超时缺省/下限/帽(ms) */
  toolTimeoutDefaultMs: 120_000,
  toolTimeoutMinMs: 1_000,
  toolTimeoutCapMs: 600_000,
  /** 权限请求超时(deny-and-continue;ms) */
  permissionTimeoutMs: 120_000,
  /** 提问桥无订阅者宽限(ms) */
  questionGraceMs: 60_000,
  /** 终结会话内存记录保留窗(ms) */
  retentionMs: 1_800_000,
  /** 闲置会话自动 close 落 store(ms) */
  idleTimeoutMs: 86_400_000,
  /** per-endUser 并发活跃会话帽 */
  maxSessionsPerEndUser: 8,
  /** messages/tool-results 两端点专项体帽(字节) */
  mediaMaxBodyBytes: 20 * 1024 * 1024,
  /** messages blocks 项数帽 */
  blocksMaxItems: 64,
  /** 文本块字符帽 */
  textBlockMaxChars: 262_144,
  /** 工具回执 content 项数帽 */
  receiptContentMaxItems: 64,
  /** 工具回执 error message 字符帽 */
  receiptErrorMessageMaxChars: 4_096,
  /** 提问回执 freeText 字符帽 */
  answerFreeTextMaxChars: 16_384,
  /** 列表分页 */
  listLimitDefault: 50,
  listLimitMax: 200,
  /** exclude token 数帽 */
  excludeTokensMax: 16,
  /** 回执幂等判别墓碑窗(终局 callId/requestId 保留数) */
  receiptTombstones: 256,
  /** 轮末出站通知:至多重试次数(初发 1 + 重试 3 = 至多 4 次尝试;doc/98 §五-5.4) */
  notifyMaxRetries: 3,
  /** 轮末出站通知:单次投递超时(ms;短超时,恒不阻断会话主链) */
  notifyTimeoutMs: 5_000,
  /** 轮末出站通知:重试退避基数(ms;指数 ×2:500/1000/2000) */
  notifyBackoffMs: 500,
  // ———— doc/98 §六 增笔 2026-09-03(G4-c 用户授权代拍,doc/118 §八):serve 并发
  // 审计 Wave 0–2 各泳道落地的本地缺省(registry.ts / notify.ts / subscriber-writer.ts)
  // 迁入冻结面单源,数值逐字节等于原本地常量;消费方一律改引本表。
  // `maxRetainedSessions` / `maxSessionLifetimeMs` / `maxTurnsPerSession` 恒不设——
  // 按租户/宿主配置,无冻结缺省,刻意不入本表(doc/98 §六 注记)。
  /** 曾有订阅者又全部离场的运行会话:宽限多久 interrupt(ms;doc/98 §六,SC-17) */
  orphanGraceMs: 60_000,
  /** 订阅者离场后 idle 持续多久 close 落 store(ms;doc/98 §六,SC-17) */
  idleAfterGoneMs: 300_000,
  /** 每条 SSE 连接用户态待写队列上限(字节;超界按慢消费者策略处置;doc/98 §六,SC-11) */
  maxSubscriberBufferBytes: 2 * 1024 * 1024,
  /** SSE 连接持续 paused 多久判慢消费者(ms;doc/98 §六,SC-11) */
  slowSubscriberGraceMs: 10_000,
  /** 治理扫描间隔(ms;sweep 已增量化,成本 O(到期项);doc/98 §六,SC-17) */
  sweepIntervalMs: 10_000,
  /** 轮末通知延后复判窗(ms;有订阅者时延后一拍复判离场;doc/98 §五-5.4,SC-19) */
  notifyDeferMs: 2_000,
  /** 轮末出站通知:在飞投递上限(doc/98 §五-5.4 有界化,SC-08) */
  notifyMaxInflight: 32,
  /** 轮末出站通知:等待队列上限(满则丢弃最新到达者,reason queue_full) */
  notifyMaxQueue: 1024,
  /** 轮末出站通知:连续终败多少次打开目标级熔断 */
  notifyBreakerFailureThreshold: 5,
  /** 轮末出站通知:熔断打开时长(ms;到期半开放行 1 个探测) */
  notifyBreakerOpenMs: 30_000,
} as const;

/** endUserId 形制(doc/89 契约 1 同形) */
export const END_USER_ID_PATTERN = /^[\x21-\x7E]{1,128}$/;
/** 客户端工具名形制 */
export const CLIENT_TOOL_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;
/** exclude 过滤 token 形制 */
export const EXCLUDE_TOKEN_PATTERN = /^[a-z][a-z0-9_]*$/;
/** 图片 mime 白名单(messages blocks 与工具回执 content 同表) */
export const IMAGE_MIME_PATTERN = /^image\/(png|jpeg|webp|gif)$/;

// ———————————————————————— 错误码词表(doc/98 §七) ————————————————————————

export const V2_ERROR_CODE = {
  unauthorized: 'unauthorized',
  forbidden: 'forbidden',
  sessionNotFound: 'session_not_found',
  sessionEnded: 'session_ended',
  /** RFC-CONC-1 §2.3 增笔:终端用户层共享预算额度耗尽亦落本码,detail{archive, budget_exhausted}。 */
  sessionLimitExceeded: 'session_limit_exceeded',
  /** RFC-CONC-1 §2.3 增笔:恢复时预算结果未知或账本无 claim 亦落本码,detail{archive, budget_unconfirmed}。 */
  resumeUnavailable: 'resume_unavailable',
  createFailed: 'create_failed',
  validationFailed: 'validation_failed',
  payloadTooLarge: 'payload_too_large',
  midturnBlocksRejected: 'midturn_blocks_rejected',
  callNotFound: 'call_not_found',
  callAlreadyResolved: 'call_already_resolved',
  callExpired: 'call_expired',
  requestNotFound: 'request_not_found',
  requestAlreadyResolved: 'request_already_resolved',
  requestExpired: 'request_expired',
  digestMismatch: 'digest_mismatch',
  methodNotAllowed: 'method_not_allowed',
  invalidJson: 'invalid_json',
  notFound: 'not_found',
  /** ①resume/⑧history:store 损坏结构化上抛(恒不静默回残缺历史) */
  storeCorrupted: 'store_corrupted',
  // ———— doc/98 §七 增笔 2026-09-03(G4-a 用户授权代拍,doc/118 §八):以下五码
  // 由 serve 并发审计 Wave 0–2 各泳道先以候拍字面落地,现按代拍结论定字面;
  // 429/503 恒携 Retry-After。Kotlin/Swift 持份候各端批次对表(doc/97 / doc/108 候办卡)。
  /**
   * doc/98 §七 增笔 2026-09-03(G4 代拍):路由层统一错误边界的兜底码(500)——处理器
   * 内任何逃逸异常/未捕获拒绝都收成此结构化信封,进程恒不退出(SC-01,消解 S-01)。
   */
  internalError: 'internal_error',
  /**
   * doc/98 §七 增笔 2026-09-03(G4 代拍):服务器正在优雅关闭(drain/closeAll 已启动),
   * 新建/恢复会话一律 503 + Retry-After——此前只能误报 400 create_failed 或 429
   * (SC-02;Wave 1 SC-14 drain 同码)。与 overloaded 分开:draining 是「正在关闭,
   * 换台机器」。
   */
  draining: 'draining',
  /**
   * doc/98 §七 增笔 2026-09-03(G4 代拍):宿主 rateLimit 缝拒绝(429,恒携 Retry-After;
   * SC-13 AdmissionController)。
   * PL-22 注记 2026-09-06(doc/125 结论 12,不占 contract 号):平台套餐并发 / 月度终端用户帽
   * (铸令牌 429 plan_concurrency_exceeded / plan_end_users_exceeded)端上亦映射本码,信封加法
   * `detail: { scope: 'plan' }` 供客户端区分「本机限流」与「开发者套餐配额」;Retry-After 取 api 值。
   * RFC-CONC-1 增笔 2026-11-07(A1):每终端用户 SSE 帽与执行授权上限亦落本码,detail.scope 为 sse / execution。
   */
  rateLimited: 'rate_limited',
  /**
   * doc/98 §七 增笔 2026-09-03(G4 代拍):本机过载(503,恒携 Retry-After)——总会话帽/
   * SSE 连接帽/在飞体总预算超限、事件循环延迟 p99 超阈、铸令牌闸队满/排队超时
   * (SC-13/SC-23)。overloaded 是「本机忙,稍后再来」。
   * RFC-CONC-1 增笔 2026-11-07(用户拍板会签):全部 /v2 端点的本机容量不足(连接池与 SQL 队列、
   * 工作集与存储、可见性无法判定、部署级预算耗尽)恒携 Retry-After 与白名单 detail{scope, reason}
   * (V2_ERROR_DETAIL_VOCABULARY;ownership 例外不带 reason);提交结果未知恒不落本码。
   */
  overloaded: 'overloaded',
  /**
   * doc/98 §七 增笔 2026-09-03(G4 代拍):上游平台暂不可用(503,恒携 Retry-After——取平台
   * Retry-After 或本地退避)——平台内置形铸令牌/配置拉取撞 429/5xx/网络错(SC-23,消解
   * S-15/C-12)。与 overloaded 分开:overloaded 是「本机忙」,upstream_unavailable 是
   * 「上游坏,重试无益于加压」;此前一律误报 400 create_failed。
   */
  upstreamUnavailable: 'upstream_unavailable',
  // ———— doc/116 §4.4 / doc/117 V-1·V-3(会话持久化与上下文压缩;加法)————
  /** ⑨compact / ⑩checkpoints POST / ⑪restore:会话轮进行中(空闲期语义,不排队;409) */
  turnRunning: 'turn_running',
  /** ⑪restore / ⑫delete:快照不存在(404) */
  checkpointNotFound: 'checkpoint_not_found',
  /** ⑪restore:快照归属会话与路径会话不一致(跨会话恢复 = 越界;409) */
  sessionMismatch: 'session_mismatch',
  /** ⑨–⑫:工厂未配置 checkpoints(快照目录/存储未接线;409,可解释不静默 404) */
  checkpointsNotWired: 'checkpoints_not_wired',
  /** ① body.cwd:未配 cwdPolicy(fail-closed,D-6 A)或不在 allowedRoots 子树 / 策略拒绝(400) */
  cwdNotAllowed: 'cwd_not_allowed',
  /** ① body.cwd:非绝对路径 / 不存在 / 不是目录(400) */
  cwdInvalid: 'cwd_invalid',
  /** ① resume:cwdOnResume='stored' 而 meta.cwd 目录已不存在(409) */
  cwdUnavailable: 'cwd_unavailable',
  /**
   * ⑲ POST …/cwd(doc/117 W-2):会话的内层装配未提供执行器/权限门重建面(注入形内层工厂
   * 未接 ServeSessionDriver.bindCwdRebinder),切换 fail-closed 拒绝(409;平台内置形恒支持)。
   */
  cwdSwitchUnsupported: 'cwd_switch_unsupported',
  // ———— doc/117 §十 F-3(二期:fork 与快照导出/导入;加法)————
  /** ① body.fork:源会话不在本租户 store / 快照不存在(404;他租户在册源会话为 403 forbidden) */
  forkSourceNotFound: 'fork_source_not_found',
  /** ⑱ import:字节不是合法导出体(format / schema / 附件 sha256 / 消息形任一不过;篡改即拒;400) */
  checkpointImportInvalid: 'checkpoint_import_invalid',
  // ———— doc/123 §3.6 音频直连两端点(⑳ transcriptions / ㉑ speech;加法,2026-09-05)————
  /**
   * ⑳㉑:bundle 有效能力档 `platform.speechToText` / `platform.textToSpeech` 未开(403;message
   * 携位名与控制台修复指引)。与 SDK 装配期 `capability_disabled`(TansrSdkError)同名同义
   * ——直连端点不经工具白名单,受能力位闸。
   */
  capabilityDisabled: 'capability_disabled',
  /**
   * ⑳㉑:会话无平台直连面(注入形内层工厂 / 自实现句柄未透出 `platformAudio`;409,可解释不
   * 静默 404)。平台内置形(createAgentSessionFactory({ platform }))恒有面。
   */
  platformUnavailable: 'platform_unavailable',
  /** PST-SERVE-01：原 messages 的耐久受理事实，与旧 INJ 投递状态分离。 */
  inputConflict: 'input_conflict',
  inputUnknown: 'input_unknown',
  inputCapacity: 'input_capacity',
  inputUnavailable: 'input_unavailable',
  /** INIT-01：只读呈现恢复拒绝，不借旧全量history隐式兜底。 */
  recoveryProjectionPending: 'recovery_projection_pending',
  recoveryProjectionStale: 'recovery_projection_stale',
  recoveryProjectionLimit: 'recovery_projection_limit',
  recoveryProjectionUnsupported: 'recovery_projection_unsupported',
  /**
   * RFC-CONC-1 增笔草案(CONC-01 K17,用户裁决 2026-11-09;待主会话审与用户会签):② messages 三个入口——
   * 会话的归档原提交同键重放用尽或结果未知,须显式续办或冷恢复对账(409,不携 Retry-After,重试无益)。
   * 重放进行中改回 503 overloaded(原拒绝的登记 detail);两者都不再 202 缓冲。
   */
  reconciliationRequired: 'reconciliation_required',
} as const;
export type V2ErrorCode = (typeof V2_ERROR_CODE)[keyof typeof V2_ERROR_CODE];

// ———————————————————————— error.detail 词表(doc/98 §七-2;RFC-CONC-1 §2.5,用户拍板会签 2026-11-07) ————————————————————————

/**
 * `error.detail.scope` 登记值。开放词:接收方只校验形状(V2_ERROR_DETAIL_SCOPE_PATTERN),登记表外的值合法、
 * 不得据此拒收;服务端只发登记值,新值先登记后发出(RFC-CONC-1 §2.5.5 第 2 条)。
 */
export const V2_ERROR_DETAIL_SCOPE = {
  plan: 'plan',
  archive: 'archive',
  storage: 'storage',
  contextMaterials: 'context.materials',
  sql: 'sql',
  visibility: 'visibility',
  session: 'session',
  resource: 'resource',
  request: 'request',
  sse: 'sse',
  platform: 'platform',
  auth: 'auth',
  execution: 'execution',
  ownership: 'ownership',
  routing: 'routing',
} as const;
export type V2ErrorDetailScope = (typeof V2_ERROR_DETAIL_SCOPE)[keyof typeof V2_ERROR_DETAIL_SCOPE];

/**
 * `error.detail.reason` 登记值(34 个:补登 6 个 + 纳入 28 个)。与统一层保留的 17 个 reason 不重名
 * (RFC-CONC-1 §2.5.5 第 3 条);只用于文案、观测与可选的差异化退避,重试决策不依据它。
 */
export const V2_ERROR_DETAIL_REASON = {
  capacityExceeded: 'capacity_exceeded',
  budgetBusy: 'budget_busy',
  budgetUnavailable: 'budget_unavailable',
  budgetUnconfirmed: 'budget_unconfirmed',
  budgetExhausted: 'budget_exhausted',
  storageCapacityExceeded: 'storage_capacity_exceeded',
  worksetWaitTimeout: 'workset_wait_timeout',
  publicationQueueFull: 'publication_queue_full',
  materialRequired: 'material_required',
  poolSaturated: 'pool_saturated',
  poolWaitTimeout: 'pool_wait_timeout',
  sessionQueueFull: 'session_queue_full',
  lockTimeout: 'lock_timeout',
  deadlock: 'deadlock',
  sqlUnavailable: 'sql_unavailable',
  visibilityUnknown: 'unknown',
  residentCap: 'resident_cap',
  workQueueFull: 'work_queue_full',
  workQueueTimeout: 'work_queue_timeout',
  tenantShare: 'tenant_share',
  eventLoopDelay: 'event_loop_delay',
  memoryCritical: 'memory_critical',
  bodyBudget: 'body_budget',
  maxSseConnections: 'max_sse_connections',
  maxSseConnectionsPerEndUser: 'max_sse_connections_per_end_user',
  sessionSubscribers: 'session_subscribers',
  mintSaturated: 'mint_saturated',
  controlQueueFull: 'control_queue_full',
  authQueueFull: 'queue_full',
  authorizationSaturated: 'authorization_saturated',
  endUserAuthorizations: 'end_user_authorizations',
  notAllowedOnResume: 'not_allowed_on_resume',
  cwdMissing: 'missing',
  notAbsolute: 'not_absolute',
} as const;
export type V2ErrorDetailReason = (typeof V2_ERROR_DETAIL_REASON)[keyof typeof V2_ERROR_DETAIL_REASON];

/** scope → 可发的 reason;空表 = 该 scope 不带 reason(`ownership` 另可带调用方自己的 `sessionId`,形制归恢复路由 RFC)。 */
export const V2_ERROR_DETAIL_VOCABULARY: Readonly<Record<V2ErrorDetailScope, readonly V2ErrorDetailReason[]>> = {
  plan: [],
  archive: ['capacity_exceeded', 'budget_busy', 'budget_unavailable', 'budget_unconfirmed', 'budget_exhausted'],
  storage: ['storage_capacity_exceeded', 'workset_wait_timeout', 'publication_queue_full'],
  'context.materials': ['material_required'],
  sql: ['pool_saturated', 'pool_wait_timeout', 'session_queue_full', 'lock_timeout', 'deadlock', 'sql_unavailable'],
  visibility: ['unknown'],
  session: ['resident_cap', 'work_queue_full', 'work_queue_timeout', 'tenant_share'],
  resource: ['event_loop_delay', 'memory_critical'],
  request: ['body_budget'],
  sse: ['max_sse_connections', 'max_sse_connections_per_end_user', 'session_subscribers'],
  platform: ['mint_saturated', 'control_queue_full'],
  auth: ['queue_full'],
  execution: ['authorization_saturated', 'end_user_authorizations'],
  ownership: [],
  routing: [],
};

/** `409 cwd_unavailable` 的 detail 只带 reason、不带 scope(doc/98 §七 FX-C-08)。 */
export const V2_CWD_UNAVAILABLE_REASONS: readonly V2ErrorDetailReason[] = ['not_allowed_on_resume', 'missing', 'not_absolute'];

/** 形状:scope 为点分小写段,reason 与统一层 DomainCode 同形;两者均 ≤ V2_ERROR_DETAIL_TEXT_MAX 字符。 */
export const V2_ERROR_DETAIL_SCOPE_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/;
export const V2_ERROR_DETAIL_REASON_PATTERN = /^[a-z][a-z0-9_]*$/;
export const V2_ERROR_DETAIL_TEXT_MAX = 64;

// ———————————————————————— 控制帧(doc/98 §三,三族六名) ————————————————————————

export const CONTROL_FRAME = {
  toolRequest: 'server.tool.request',
  toolCancel: 'server.tool.cancel',
  permissionRequest: 'server.permission.request',
  permissionClosed: 'server.permission.closed',
  questionRequest: 'server.question.request',
  questionClosed: 'server.question.closed',
  // S-ARCH P2(用户拍板 2026-09-02「同意」,doc/98 §三增笔四族七名):平台
  // 提示帧下发端上——thinking_unavailable_on_face/balance_low 等非致命降级
  // 结构化告知,端侧可渲染「为什么这次没有思考」;旧端未知帧兜底恒安全
  // (Android UnknownControlFrame / iOS 同律实证)。
  platformWarning: 'server.platform.warning',
} as const;
export type ControlFrameName = (typeof CONTROL_FRAME)[keyof typeof CONTROL_FRAME];

const CONTROL_FRAME_NAMES: ReadonlySet<string> = new Set(Object.values(CONTROL_FRAME));

/** 判别一个流内条目是否控制帧(编码器/过滤器共用;gap 帧另路不经此判) */
export function isControlFrameType(type: string): type is ControlFrameName {
  return CONTROL_FRAME_NAMES.has(type);
}

// ———————————————————————— 重放缺口控制帧 server.replay.gap(doc/98 §三-5;/v1 /v2 同帧同形) ————————————————————————

/**
 * RF-05a(核心组件设计审查 RV-4-06):gap 帧的事件名、载荷键集与 reason 词表在此冻结——本文件是
 * `pnpm contract:check` MANIFEST `sha256` 的事实源,改形不 `--bump` 即门红(此前形只在 types.ts 接口里,
 * 对门不可见)。帧恒不带 `id:`(不扰动客户端 Last-Event-ID 游标),不在 CONTROL_FRAME 三族(不受 exclude
 * 过滤、不携 `ts`),Kotlin / Swift 按事件名与 `reason` 字面对表。
 */
export const REPLAY_GAP_EVENT = 'server.replay.gap';

/**
 * 缺口原因(/v2 注册仓签发;/v1 不携):
 * - `evicted`:请求游标之后的事件已被环形缓冲逐出(或 drop-oldest 策略丢帧,requestedAfterSeq = -1);
 * - `ahead_of_log`:游标超前于日志水位(FX-C-05 纪元 gap——他人 resume 起了新纪元 / 服务重启),
 *   客户端弃旧游标全量重建。
 */
export const REPLAY_GAP_REASON = {
  evicted: 'evicted',
  aheadOfLog: 'ahead_of_log',
} as const;
export type ReplayGapReason = (typeof REPLAY_GAP_REASON)[keyof typeof REPLAY_GAP_REASON];

/** gap 帧 data 载荷(strict:键集加法必改本文件) */
export const ReplayGapNoticeSchema = z
  .object({
    type: z.literal(REPLAY_GAP_EVENT),
    sessionId: z.string(),
    /** 客户端请求的游标(Last-Event-ID;-1 = 全量 / 非重放请求) */
    requestedAfterSeq: z.number().int(),
    /** 当前缓冲里最旧仍保留的 seq(缓冲为空时缺席) */
    oldestRetainedSeq: z.number().int().optional(),
    reason: z.enum([REPLAY_GAP_REASON.evicted, REPLAY_GAP_REASON.aheadOfLog]).optional(),
    /** 会话累计逐出 / 丢弃条数(单调累计,非本次缺口大小) */
    droppedEvents: z.number().int().nonnegative(),
  })
  .strict();
export type ReplayGapNotice = z.infer<typeof ReplayGapNoticeSchema>;

/**
 * 控制帧载荷 wire 形注记(十王修案 FX-C-22 / doc/130 FX-C-S6,2026-09-07;加法):
 * 编码器(registry.ts encodeAgentStreamFrame)对**每一枚控制帧**的 data 在载荷之外多写一键
 * `ts: number`(服务端墙钟 epoch_ms,= 帧入队时刻;内核帧包络本就携 ts)——端侧据同流帧 `ts`
 * 估本地墙钟与服务端的偏差(ClockSkewEstimator),对 `expiresAt` / `deadlineAt` 类绝对时刻恒不再
 * 以本地墙钟直接比较。三枚请求帧另携 **相对时长 `ttlMs`**(自签发起的存活期;与绝对时刻并存一版),
 * 端侧判期恒优先 `receivedAt + ttlMs`,缺席才回落 `expiresAt − skew`。旧端忽略未知键。
 */
export const CONTROL_FRAME_TS_KEY = 'ts';

/** server.tool.request 载荷 */
export interface ToolRequestPayload {
  callId: string;
  name: string;
  /** 工具全量入参(已过申报 schema 校验;客户端要执行,不脱敏) */
  args: unknown;
  /** epoch_ms;客户端据此自弃过期任务 */
  deadlineAt: number;
  /** FX-C-22:自签发起的存活期(ms)= 申报 timeoutMs;端侧判期优先于 deadlineAt(相对时长不受墙钟偏差影响) */
  ttlMs: number;
}
/** server.tool.cancel 载荷 */
export interface ToolCancelPayload {
  callId: string;
}
/** server.permission.request 载荷(脱敏纪律:完整 args 恒不下发) */
export interface PermissionRequestPayload {
  requestId: string;
  name: string;
  /** summarizeCallTarget 目标摘要投影(T-K10a 同口径;无可摘要时缺席) */
  summary?: string;
  /**
   * 归因(T-K0 同口径)。`reason`(doc/113 G-6 加法,doc/98 §三 帧词表增笔):
   * source='classifier' 时携裁决人判危险的理由——端上据此呈现「裁决人判为危险:…」
   * 供终端用户终审;其余来源缺席。旧端忽略未知字段。
   */
  attribution: { decision: string; source: string; matchedRule?: string; reason?: string };
  /** 回执必须逐字复述(防「批错单」,T-K11 同律) */
  digest: string;
  /** epoch_ms;到点服务端按 deny-and-continue 收口 */
  expiresAt: number;
  /** FX-C-22:自签发起的存活期(ms)= permissionTimeoutMs;端侧判期优先于 expiresAt(保留一版后删) */
  ttlMs: number;
}
/** server.permission.closed / server.question.closed 载荷 */
export interface RequestClosedPayload {
  requestId: string;
}
/**
 * server.platform.warning 载荷(平台 t.warn 同形投影;恒不代表请求失败,
 * 回答照常——仅结构化告知非致命降级,呈现策略归端上)。
 */
export interface PlatformWarningPayload {
  code: string;
  message: string;
}
/** server.question.request 载荷(kernel Question 白名单拷贝) */
export interface QuestionRequestPayload {
  requestId: string;
  questions: Array<{
    id: string;
    prompt: string;
    options: Array<{ id: string; label: string }>;
    allowMultiple?: boolean;
  }>;
  /** 仅无订阅者宽限期激活时在场(epoch_ms) */
  expiresAt?: number;
  /** FX-C-22:与 expiresAt 同时在场(ms)= questionGraceMs;端侧判期优先于 expiresAt */
  ttlMs?: number;
}

export type ControlFramePayload =
  | ToolRequestPayload
  | ToolCancelPayload
  | PermissionRequestPayload
  | RequestClosedPayload
  | QuestionRequestPayload
  | PlatformWarningPayload;

// ——————————————— 轮末出站通知(doc/98 §五-5.4;A4-2/D5 增笔) ———————————————

/** 出站通知 HMAC 签名头(值形 `sha256=<hex>`,对原始请求体全文签) */
export const TURN_END_NOTIFY_SIGNATURE_HEADER = 'x-tansr-signature';

/** 轮终局词表(KernelEvent turn.completed/turn.aborted 的投影) */
export type TurnEndNotifyStatus = 'completed' | 'aborted';

/**
 * 轮末出站通知载荷(webhook POST 体;doc/98 §五-5.4 冻结形)。
 * 最小面纪律:恒不携消息内容、恒不携凭据——只有唤起与续订所需的定位锚;
 * 加键循「可选位加法 + 接收方未知键忽略」同律。
 */
export interface TurnEndNotifyPayload {
  sessionId: string;
  endUserId: string;
  /** 内核包络 turnId(终局帧携带时在场;缺席不落键) */
  turnId?: string;
  status: TurnEndNotifyStatus;
  /**
   * 轮终局帧的 `TerminalReason` 原值(增笔 2026-09-04,contract-v0.21 / RFC-SC-1 R4 /
   * SC-43;可选位加法):`status` 只投影 completed|aborted,本键让接收方单帧区分
   * `client_gone`(订阅者离场被策略止损)/ `internal_error`(内核故障)/ 用户中断
   * `aborted_*` / 资源上限等。终局帧携带时在场;缺席 = 此前载荷形。接收方按
   * 「已知值专项 + 未知值兜底」消费(词表随 protocol 版本加法演进,恒不做封闭枚举校验)。
   */
  reason?: TerminalReason;
  /** 轮终局帧流水位(客户端持水位比对判断是否需要 L1/L2 追赶) */
  lastSeq: number;
  /** 签发时刻(epoch ms;接收方可据此弃过期通知/防重放) */
  ts: number;
}

/**
 * 控制帧的流内形态:与 KernelEvent 共用会话 seq 计数器**带 id 进环形缓冲**
 * (断线重放必须重见业务往返;与 gap 帧「恒不带 id」刻意相反)。
 * 刻意不进 @tansr/protocol KernelEvent union(doc/94 §4.1:控制帧走 SSE
 * event 名,gap 帧先例)。
 */
export interface AgentControlEvent {
  type: ControlFrameName;
  sessionId: string;
  seq: number;
  ts: number;
  payload: ControlFramePayload;
}

// ———————————————————————— 请求体 schema(doc/98 §二) ————————————————————————

/** clientTools 参数表档(SDK defineTool ToolParameterSpec 同形;doc/98 §四-4.1) */
export interface WireToolParameterSpec {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description?: string;
  optional?: boolean;
  items?: WireToolParameterSpec;
  properties?: Record<string, WireToolParameterSpec>;
}

export const ToolParameterSpecSchema: z.ZodType<WireToolParameterSpec> = z.lazy(() =>
  z
    .object({
      type: z.enum(['string', 'number', 'boolean', 'array', 'object']),
      description: z.string().max(V2_LIMITS.toolDescriptionMaxChars).optional(),
      optional: z.boolean().optional(),
      items: ToolParameterSpecSchema.optional(),
      properties: z.record(ToolParameterSpecSchema).optional(),
    })
    .strict(),
);

function specDepth(spec: WireToolParameterSpec): number {
  let deepest = 0;
  if (spec.items !== undefined) deepest = Math.max(deepest, specDepth(spec.items));
  if (spec.properties !== undefined) {
    for (const child of Object.values(spec.properties)) {
      deepest = Math.max(deepest, specDepth(child));
    }
  }
  return deepest + 1;
}

/**
 * 端侧工具效应声明词表(应用协议 v1,doc/optimize/37 §5;kernel TOOL_EFFECTS 同值)。
 * 加法可选键:旧端侧不带即缺席;词表外 / 重复 / 超四值 400 validation。信号非闸门
 * ——只进裁决人 `<tool>` 段与遥测,不参与权限判定。
 */
export const ClientToolEffectSchema = z.enum(['irreversible', 'financial', 'external', 'affects-others']);

export const ClientToolDeclSchema = z
  .object({
    name: z.string().regex(CLIENT_TOOL_NAME_PATTERN),
    description: z.string().min(1).max(V2_LIMITS.toolDescriptionMaxChars),
    parameters: z.record(ToolParameterSpecSchema).optional(),
    readOnly: z.boolean().optional(),
    effects: z
      .array(ClientToolEffectSchema)
      .max(4)
      .refine((list) => new Set(list).size === list.length, { message: 'effects must not repeat' })
      .optional(),
    timeoutMs: z
      .number()
      .int()
      .min(V2_LIMITS.toolTimeoutMinMs)
      .max(V2_LIMITS.toolTimeoutCapMs)
      .optional(),
  })
  .strict()
  .superRefine((decl, ctx) => {
    if (decl.parameters === undefined) return;
    const serialized = JSON.stringify(decl.parameters);
    if (Buffer.byteLength(serialized, 'utf8') > V2_LIMITS.toolParametersMaxBytes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['parameters'],
        message: `parameters exceeds ${V2_LIMITS.toolParametersMaxBytes} bytes`,
      });
      return;
    }
    for (const [key, spec] of Object.entries(decl.parameters)) {
      if (specDepth(spec) > V2_LIMITS.toolParametersMaxDepth) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['parameters', key],
          message: `parameter nesting exceeds depth ${V2_LIMITS.toolParametersMaxDepth}`,
        });
      }
    }
  });
export type ClientToolDecl = z.infer<typeof ClientToolDeclSchema>;

/** ① POST /v2/sessions 请求体(未知键忽略 = 非 strict) */
export const CreateSessionBodySchema = z.object({
  prompt: z.string().optional(),
  model: z.string().optional(),
  profile: z.string().optional(),
  labels: SessionLabelsSchema.optional(),
  budget: z
    .object({
      maxUsd: z.number().positive().optional(),
      maxTokens: z.number().int().positive().optional(),
    })
    .optional(),
  tools: z.array(z.string().min(1)).optional(),
  endUser: z.object({ id: z.string().regex(END_USER_ID_PATTERN) }).optional(),
  resume: z.object({ sessionId: z.string().min(1) }).optional(),
  clientTools: z.array(ClientToolDeclSchema).max(V2_LIMITS.maxClientTools).optional(),
  capabilitiesProfile: z.string().min(1).optional(),
  /**
   * S-TH2(用户拍板 2026-09-01,doc/98 冻结面加法):思考生成(生成面旋钮)
   * ——逐轮透传内核 IRRequest.thinking(budget = 思考 token 预算,按模型
   * 方言映射;平台令牌档经 TWP reasoning 档位出线,S-TH1)。缺席 = 装配面
   * 缺省(工厂 thinking 选项),两级皆缺席恒不注入(现状零漂移)。思考的
   * 呈现走客户端 SessionView delivery(呈现面),与本键正交。
   */
  thinking: z.object({ budget: z.number().int().positive().optional() }).optional(),
  /**
   * doc/116 §3.7 / doc/117 V-3(加法):会话工作目录(绝对路径,`~` 不展开——请求方职责)。
   * 服务端经 kernel resolveSessionCwd + 工厂 `cwdPolicy` 闸:未配策略(D-6 A fail-closed)/ 越界
   * / 策略拒绝 → 400 cwd_not_allowed;非绝对 / 不存在 / 非目录 → 400 cwd_invalid。缺席 = 服务器
   * 缺省 cwd(现状零漂移)。attach 径同其余键忽略;resume 径受理并按工厂 `cwdOnResume` 对账
   * ('current' 缺省按本次并 warning;'stored' 按存储,目录已失 → 409 cwd_unavailable)。
   */
  cwd: z.string().min(1).optional(),
  /**
   * doc/117 §十 F-3(加法):自源会话 `sessionId` 的快照 `checkpointId` fork 出**新会话**并打开
   * (源会话零改动;新会话历史 = 快照 messages;新会话流紧随 session.created 签发 session.forked)。
   * 与 `resume` 互斥(同给 400 validation_failed);源会话须属同 endUser(他人在册源会话 403
   * forbidden);源不在本租户 store / 快照不存在 → 404 fork_source_not_found;快照面未接线 → 409
   * checkpoints_not_wired。其余键(prompt / model / cwd …)按新建会话同律受理。
   */
  fork: z.object({ sessionId: z.string().min(1), checkpointId: z.string().min(1) }).optional(),
});
export type CreateSessionBody = z.infer<typeof CreateSessionBodySchema>;

/** messages blocks 白名单子集(D8 终拍;IRBlock 全集刻意不受理) */
export const MessageBlockSchema = z.discriminatedUnion('t', [
  z.object({ t: z.literal('text'), text: z.string().min(1).max(V2_LIMITS.textBlockMaxChars) }),
  z.object({ t: z.literal('image'), mime: z.string().regex(IMAGE_MIME_PATTERN), data: z.string().min(1) }),
]);
export type MessageBlock = z.infer<typeof MessageBlockSchema>;

/** ② POST /v2/sessions/:id/messages 请求体(prompt 与 blocks 恒二选一) */
export const MessagesBodySchema = z
  .object({
    prompt: z.string().optional(),
    blocks: z.array(MessageBlockSchema).min(1).max(V2_LIMITS.blocksMaxItems).optional(),
    /** PST-SERVE-01：显式原输入键；未提供时保留旧内存受理语义，不承诺耐久幂等。 */
    requestId: z.string().min(1).max(128).regex(/^[A-Za-z0-9][A-Za-z0-9._~-]*$/).optional(),
  })
  .superRefine((body, ctx) => {
    const hasPrompt = body.prompt !== undefined;
    const hasBlocks = body.blocks !== undefined;
    if (hasPrompt === hasBlocks) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'exactly one of "prompt" and "blocks" is required',
      });
      return;
    }
    if (hasPrompt && (body.prompt as string).trim() === '') {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['prompt'], message: 'prompt must not be blank' });
    }
  });
export type MessagesBody = z.infer<typeof MessagesBodySchema>;

/** PST-SERVE-01 会签加法：只读可信持久来源，不是客户端配置或授权凭证。 */
const PersistenceSourceIdSchema = z.string().min(1).max(1024).refine(value =>
  value.trim().length > 0 && Buffer.byteLength(value) <= 1024 &&
  !/[\u0000-\u001f\u007f]/.test(value) && Buffer.from(value).toString('utf8') === value);
export const SessionPersistenceViewSchema = z.object({
  contract: z.literal('serve-persistence-v1'),
  sessionId: z.string().min(1).max(512),
  mode: z.enum(['terminal', 'cloud']),
  sourceId: PersistenceSourceIdSchema,
  sourceGeneration: PersistenceSourceIdSchema,
  coverage: z.array(z.enum(['history', 'memory', 'checkpoints', 'executions', 'input-receipts', 'artifacts', 'events', 'control'])).max(8),
  handoff: z.object({
    archive: z.enum(['terminal-durable-ack', 'cloud-immutable-publish']),
    trustedControl: z.boolean(), executionJournal: z.boolean(), inputReceipts: z.boolean(),
  }).strict(),
  localDisk: z.literal(false),
}).strict().superRefine((value, ctx) => {
  if (new Set(value.coverage).size !== value.coverage.length)
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['coverage'], message: 'duplicate persistence coverage' });
  if (value.handoff.archive !== (value.mode === 'terminal' ? 'terminal-durable-ack' : 'cloud-immutable-publish'))
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['handoff', 'archive'], message: 'persistence mode and handoff disagree' });
  if (value.mode !== 'cloud' && value.handoff.executionJournal)
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['handoff', 'executionJournal'], message: 'cloud journal requires cloud mode' });
});
export type V2SessionPersistenceView = z.infer<typeof SessionPersistenceViewSchema>;

/** 原请求受理的小事实；不携正文、不以此证明执行/费用完成。 */
export const InputAcceptanceReceiptSchema = z.object({
  sessionId: z.string().min(1).max(512),
  requestId: z.string().min(1).max(128).regex(/^[A-Za-z0-9][A-Za-z0-9._~-]*$/),
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  generation: PersistenceSourceIdSchema,
  state: z.enum(['accepted', 'unknown']),
  acceptedAt: z.string().datetime(),
}).strict();
export type V2InputAcceptanceReceipt = z.infer<typeof InputAcceptanceReceiptSchema>;
export const InputAcceptanceQuerySchema = z.object({
  contract: z.literal('serve-persistence-v1'), sessionId: z.string().min(1).max(512),
  receipt: InputAcceptanceReceiptSchema.nullable(),
}).strict();
export type V2InputAcceptanceQuery = z.infer<typeof InputAcceptanceQuerySchema>;
export const InputAcceptanceListSchema = z.object({
  contract: z.literal('serve-persistence-v1'), sessionId: z.string().min(1).max(512),
  receipts: z.array(InputAcceptanceReceiptSchema).max(100),
  nextCursor: z.string().min(1).max(128).regex(/^[A-Za-z0-9][A-Za-z0-9._~-]*$/).nullable(),
}).strict();
export type V2InputAcceptanceList = z.infer<typeof InputAcceptanceListSchema>;

/** INJ-1 host extension: strict target and intent; old messages schema remains unchanged. */
export const InputTargetSchema = z.object({
  historyEpoch: z.string().min(1).max(128), turnId: z.string().min(1).max(128),
}).strict();
export const SubmitInputBodySchema = z.object({
  inputId: z.string().min(1).max(128),
  target: InputTargetSchema,
  content: z.union([
    z.object({ text: z.string().min(1).max(V2_LIMITS.textBlockMaxChars) }).strict(),
    z.object({ blocks: z.array(z.object({ t: z.literal('text'), text: z.string().min(1).max(V2_LIMITS.textBlockMaxChars) }).strict()).min(1).max(V2_LIMITS.blocksMaxItems) }).strict(),
  ]),
  ack: z.enum(['memory', 'durable']).optional(),
}).strict();

/** 工具回执 content 项(IRToolContent 白名单 + 图片 mime 白名单) */
export const ReceiptContentSchema = IRToolContentSchema.superRefine((item, ctx) => {
  if (item.t === 'image' && !IMAGE_MIME_PATTERN.test(item.mime)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['mime'], message: 'unsupported image mime' });
  }
});

/** ⑨ POST /v2/sessions/:id/tool-results/:callId 请求体 */
export const ToolResultReceiptSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ok'),
    content: z.array(ReceiptContentSchema).min(1).max(V2_LIMITS.receiptContentMaxItems),
    isError: z.boolean().optional(),
  }),
  z.object({
    status: z.literal('error'),
    message: z.string().min(1).max(V2_LIMITS.receiptErrorMessageMaxChars),
  }),
]);
export type ToolResultReceipt = z.infer<typeof ToolResultReceiptSchema>;

/**
 * ⑩ deny 回执可选归因词表(十王修案 FX-C-22 / doc/130 FX-C-S6;加法键):端侧对权限帧「到达即过期」
 * (`ttlMs` 缺席且经 skew 修正后 `expiresAt` 仍已过)**不再静默自弃**——记 notice 并回 deny 携
 * `reason: 'expired_on_arrival'`,让服务端可观测(结构化日志 bridge.permission_receipt)。词表外 → 400。
 */
export const PERMISSION_DENY_REASON = {
  expiredOnArrival: 'expired_on_arrival',
} as const;
export type PermissionDenyReason = (typeof PERMISSION_DENY_REASON)[keyof typeof PERMISSION_DENY_REASON];

/** ⑩ POST /v2/sessions/:id/permission/:requestId 请求体 */
export const PermissionReceiptSchema = z.object({
  digest: z.string().min(1),
  verdict: z.enum(['allow', 'deny']),
  /** FX-C-22 加法:deny 归因(端侧 SDK 代答时携;用户手答缺席) */
  reason: z.enum([PERMISSION_DENY_REASON.expiredOnArrival]).optional(),
});
export type PermissionReceipt = z.infer<typeof PermissionReceiptSchema>;

/** ⑪ POST /v2/sessions/:id/questions/:requestId 请求体 */
export const QuestionReceiptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOptionIds: z.array(z.string()),
        freeText: z.string().max(V2_LIMITS.answerFreeTextMaxChars).optional(),
      }),
    )
    .min(1),
});
export type QuestionReceipt = z.infer<typeof QuestionReceiptSchema>;

// ———————————————————————— 响应投影形(doc/98 §二-⑥/⑦) ————————————————————————

/** 会话粗态词表(⑥;视图七态是客户端投影,服务端只报驱动粗态) */
export type V2SessionStatus = 'running' | 'idle' | 'ended';

/** ⑥ 元信息响应形(⑦ 列表项同形) */
export interface V2SessionMetaView {
  sessionId: string;
  endUserId: string;
  status: V2SessionStatus;
  live: boolean;
  lastSeq: number;
  createdAt: string;
  lastActivityAt: string;
  title?: string;
  /** OBS-05：运行中句柄的只读投影；休眠/旧服务缺席即未知，不按累计usage猜测。 */
  context?: SessionContextState;
  /** 装配时授权媒体目录；执行时仍由平台验证当前授权，缺席不猜能力或限制。 */
  media?: V2SessionMediaView;
  /** 显式 include=applicationPrompt 才返回；不含正文，sdk 指开发者宿主段 S。缺席即未知。 */
  applicationPrompt?: ApplicationPromptInfo;
}

export interface V2SessionMediaView {
  capabilities: { imageGen: boolean; videoGen: boolean; speechToText: boolean; textToSpeech: boolean };
  models: AppBundlePlatformModels;
  sampledAt: number;
}

/**
 * 回执受理结果词表(服务端内部投影,路由 → HTTP 映射见 doc/98 §七;
 * 'invalid' = 回执形状合法但与挂起请求语义不符——⑪ answers 与请求帧
 * questions 失配等,映射 400 validation_failed,挂起请求留席)。
 */
export type ReceiptOutcome =
  | 'accepted'
  | 'not_found'
  | 'already_resolved'
  | 'expired'
  | 'digest_mismatch'
  | 'invalid';

// ———————————————————————— exclude 过滤(doc/98 §三-4) ————————————————————————

/** 解析 ?exclude= 逗号表;非法返回 null(路由回 400) */
export function parseExcludeTokens(raw: string | null): string[] | null {
  if (raw === null || raw === '') return [];
  const tokens = raw
    .split(',')
    .map((token) => token.trim())
    .filter((token) => token !== '');
  if (tokens.length > V2_LIMITS.excludeTokensMax) return null;
  for (const token of tokens) {
    if (!EXCLUDE_TOKEN_PATTERN.test(token)) return null;
  }
  return tokens;
}

/** 事件是否被 exclude 命中(控制帧与 gap 帧恒不受过滤,调用方先判) */
export function isExcluded(eventType: string, tokens: readonly string[]): boolean {
  for (const token of tokens) {
    if (eventType === token || eventType.startsWith(token + '.')) return true;
  }
  return false;
}

// ———————— 手动压缩与上下文快照(doc/116 §4.4 / doc/117 V-1;端点 ⑨–⑫,加法) ————————

/** 快照标签字符帽(kernel ContextCheckpointMetaSchema.label 同值) */
export const CHECKPOINT_LABEL_MAX_CHARS = 120;
/** 手动压缩附加指令字符帽(注入面定界;kernel 不设帽,服务端体面从紧) */
export const COMPACT_INSTRUCTIONS_MAX_CHARS = 4_096;

/** compact / restore 体的 checkpoint 选项形:布尔开关或携标签的对象 */
export const CheckpointOptionSchema = z.union([
  z.boolean(),
  z.object({ label: z.string().max(CHECKPOINT_LABEL_MAX_CHARS).optional() }),
]);

/** ⑨ POST /v2/sessions/:id/compact 请求体(全键可选;未知键忽略) */
export const CompactBodySchema = z.object({
  instructions: z.string().max(COMPACT_INSTRUCTIONS_MAX_CHARS).optional(),
  /**
   * 压缩前是否落 pre_compaction 快照:false 关;true / { label } 开(label 为快照标签);
   * 缺席 = 工厂 checkpoints.autoBeforeCompact 缺省(true)。
   */
  checkpoint: CheckpointOptionSchema.optional(),
});
export type CompactBody = z.infer<typeof CompactBodySchema>;

/** ⑩ POST /v2/sessions/:id/checkpoints 请求体 */
export const CheckpointBodySchema = z.object({
  label: z.string().max(CHECKPOINT_LABEL_MAX_CHARS).optional(),
});
export type CheckpointBody = z.infer<typeof CheckpointBodySchema>;

/** ⑪ POST /v2/sessions/:id/checkpoints/:cid/restore 请求体 */
export const RestoreBodySchema = z.object({
  /** 恢复前是否先落 pre_restore 快照(缺省 true;false 关) */
  checkpoint: z.boolean().optional(),
});
export type RestoreBody = z.infer<typeof RestoreBodySchema>;

/** 显式祖先导航；旧 restore 的请求与结果保持原义。 */
export const BranchSummaryBodySchema = z.object({
  instructions: z.string().max(COMPACT_INSTRUCTIONS_MAX_CHARS).optional(),
}).strict();
export type BranchSummaryBody = z.infer<typeof BranchSummaryBodySchema>;

export const BranchSummaryResultSchema = z.object({
  status: z.literal('installed'),
  checkpointId: z.string(),
  preRestoreCheckpointId: z.string(),
  fromMessages: z.number().int().nonnegative(),
  targetMessages: z.number().int().nonnegative(),
  toMessages: z.number().int().nonnegative(),
  summaryMessageCount: z.literal(1),
});
export type BranchSummaryResult = z.infer<typeof BranchSummaryResultSchema>;

/**
 * 快照 meta 的 wire 投影(⑩ POST 201 体 / ⑩ GET 列表项;doc/116 §3.2 去 schemaVersion 与
 * messages)。trigger 词表锚定 kernel ContextCheckpointTrigger(manual / pre_compaction /
 * pre_clear / pre_restore),自由文本兜底(kernel 扩值不 bump)。cwd 为快照时工作目录
 * (session.created.cwd 同口径,已在 wire)。
 */
export interface V2CheckpointMeta {
  checkpointId: string;
  sessionId: string;
  /** ISO-8601 */
  createdAt: string;
  trigger: string;
  label?: string;
  cwd: string;
  model?: { provider: string; model: string };
  tokens?: { estimated: number };
  /** pre_compaction 快照对应的压缩执行 id(与 session.compacted.compactionId 对账;有则在场) */
  compactionId?: string;
  messageCount: number;
}

/**
 * ⑨ 200 响应形(doc/116 §4.3 CompactResult 逐字;失败形加可选 checkpointId / message:
 * doc/116 §5.1「失败快照保留、结果携 checkpointId 与 reason」——已落的盘不回滚)。
 * `turn_running` 不在本体内:恒以 409 错误信封表达(doc/116 §4.4);显式 `checkpoint`
 * 真值而快照面未接线亦以 409 `checkpoints_not_wired` 信封表达(不静默压缩)。
 */
export type V2CompactResult =
  | {
      status: 'compacted';
      compactionId: string;
      removedRange: [number, number];
      checkpointId?: string;
    }
  | {
      status: 'rejected';
      reason: 'empty_history' | 'not_configured' | 'hook_blocked';
    }
  | {
      status: 'failed';
      /** kernel CompactionFailureReason 原值(词表随 kernel 加法演进;消费方按未知值兜底) */
      reason: string;
      /** 失败诊断文案(kernel 出具) */
      message: string;
      checkpointId?: string;
    };

/**
 * ⑪ 200 响应形(doc/116 §4.3 RestoreResult 成功形逐字;拒绝形恒以错误信封表达:
 * turn_running 409 / checkpoint_not_found 404 / session_mismatch 409 / checkpoints_not_wired 409)。
 */
export interface V2RestoreResult {
  status: 'restored';
  checkpointId: string;
  fromMessages: number;
  toMessages: number;
  /** 恢复前自动落的 pre_restore 快照 id(body.checkpoint !== false 时在场) */
  preRestoreCheckpointId?: string;
}

/** ⑩ GET /v2/sessions/:id/checkpoints 响应形 */
export interface V2CheckpointList {
  checkpoints: V2CheckpointMeta[];
}

// ———————— cwd 中途切换(doc/116 §3.7 D-7 / doc/117 W-2;端点 ⑲,加法) ————————

/** ⑲ POST /v2/sessions/:id/cwd 请求体(cwd 必填非空;形态四查与策略闸在工厂经 kernel resolveSessionCwd) */
export const SetCwdBodySchema = z.object({
  cwd: z.string().min(1),
});
export type SetCwdBody = z.infer<typeof SetCwdBodySchema>;

/**
 * ⑲ 200 响应形:cwd = 切换后会话 cwd(策略/解析产物,可与请求形态不同——`resolve` 策略映射或
 * 路径归一);from = 切换前 cwd。拒绝形恒以错误信封表达:turn_running 409 / cwd_not_allowed 400
 * (未配 cwdPolicy 或策略拒)/ cwd_invalid 400(非绝对 / 不存在 / 非目录)/ session_ended 409 /
 * cwd_switch_unsupported 409(内层工厂未提供执行器重建面)。目标与当前相同亦回 200(cwd === from,
 * 零副作用、不签发事件)。
 */
export interface V2SetCwdResult {
  cwd: string;
  from: string;
}
// ———————— fork 与快照导出/导入(doc/117 §十 F-3;端点 ⑰ export / ⑱ import + ① fork 键,加法) ————————

/**
 * ⑱ POST /v2/sessions/:id/checkpoints/import 二进制体帽(32 MiB;超限 413 payload_too_large)。
 * 独立于缺省体帽 / 媒体体帽:导出体 = 快照 JSON + 全部图像附件 base64,量级以「一次完整上下文
 * 含图」计,与 ②messages 的 20 MiB 媒体帽相当而略宽;不入 V2_LIMITS 冻结表(端点专项常量)。
 */
export const CHECKPOINT_IMPORT_MAX_BODY_BYTES = 32 * 1024 * 1024;

/**
 * ⑰ GET /v2/sessions/:id/checkpoints/:cid/export 响应 content-type(自包含字节,原样落文件即可;
 * 体形为 kernel 导出体 `{ format:'tansr-checkpoint/1', checkpoint, attachments }`,消费方恒经 ⑱ 导入,
 * 不承诺可编辑)。
 */
export const CHECKPOINT_EXPORT_CONTENT_TYPE = 'application/octet-stream';

/** 路径段 `checkpoints/import` 的保留字(⑱;与 ⑮⑯⑰ 的 `:cid` 段同位——checkpointId 恒为 ULID,不会撞名) */
export const CHECKPOINT_IMPORT_SEGMENT = 'import';

// ———————— 音频直连(doc/123 §3.6 / D-A9 ②;端点 ⑳ transcriptions / ㉑ speech,加法 2026-09-05) ————————
//
// 两端点 = 服务端持 app token 代打平台 `/t1/asr` / `/t1/tts`(托管拓扑的 SDK 直连方法类比):
// 会话在册 + 归属 + 能力位闸(platform.speechToText / textToSpeech)→ 体白名单校验 → 经工厂刷新
// fetch 代打 → 成功归一 TranscriptData / SpeechData(@tansr/sdk 同一 parse 单点;计量/售价位不下发
// 端侧)、上游错误码透传(状态码 + code;message 经 i18n 包装)。**不触会话历史、不签发事件、
// 协议包零触碰**(不新 KernelEvent、不新 IR 块,故不占 contract 号)。

/**
 * ⑳㉑ 专项体帽(32 MiB;超限 413 payload_too_large)——与平台 `/t1/asr` 32MB 体帽同值(imagegen
 * 富输入同帽先例):ASR 音频以 data:audio/*;base64 承载,32 MB ≈ 24 MB 原始音频。端点专项常量,
 * 不入 V2_LIMITS 冻结表(⑱ import 同处置)。
 */
export const AUDIO_MAX_BODY_BYTES = 32 * 1024 * 1024;

/** ⑳ audio 位形制:data:audio/<subtype>;base64,… 或 http(s) URL(doc/123 §3.1;mime 白名单由平台硬校验) */
export const AUDIO_INPUT_PATTERN = /^(data:audio\/[a-z0-9.+-]+;base64,|https?:\/\/)/i;

/** ㉑ format 词表(doc/123 §3.2;家族不受理的格式由平台按面档回落) */
export const AUDIO_SPEECH_FORMATS = ['wav', 'mp3'] as const;

/** ⑳ language 提示与 ㉑ voice 的字符帽(注入面定界;平台再校验) */
export const AUDIO_LANGUAGE_MAX_CHARS = 16;
export const AUDIO_VOICE_MAX_CHARS = 64;
/** ⑳ prompt(领域提示)字符帽(注入面定界) */
export const AUDIO_PROMPT_MAX_CHARS = 2_048;
/** ㉑ input 字符帽(服务端体面从紧;平台按模型 maxChars 再钳,缺省 2000) */
export const AUDIO_SPEECH_INPUT_MAX_CHARS = 20_000;

/**
 * ⑳ POST /v2/sessions/:id/audio/transcriptions 请求体(doc/123 §3.1 逐字;未知键忽略 = 非 strict,
 * 白名单键原样代打——恒不把未知键透传平台)。
 */
export const AudioTranscriptionsBodySchema = z.object({
  model: z.string().min(1).optional(),
  audio: z.string().regex(AUDIO_INPUT_PATTERN),
  language: z.string().min(2).max(AUDIO_LANGUAGE_MAX_CHARS).optional(),
  diarize: z.boolean().optional(),
  prompt: z.string().max(AUDIO_PROMPT_MAX_CHARS).optional(),
});
export type AudioTranscriptionsBody = z.infer<typeof AudioTranscriptionsBodySchema>;

/** ㉑ POST /v2/sessions/:id/audio/speech 请求体(doc/123 §3.2 逐字;input 非空白) */
export const AudioSpeechBodySchema = z.object({
  model: z.string().min(1).optional(),
  input: z
    .string()
    .max(AUDIO_SPEECH_INPUT_MAX_CHARS)
    .refine((s) => s.trim().length > 0, { message: 'input must not be blank' }),
  voice: z.string().min(1).max(AUDIO_VOICE_MAX_CHARS).optional(),
  format: z.enum(AUDIO_SPEECH_FORMATS).optional(),
  speed: z.number().positive().optional(),
});
export type AudioSpeechBody = z.infer<typeof AudioSpeechBodySchema>;

/** 音频子路径段词表(`/v2/sessions/:id/audio/<segment>`;⑳ transcriptions / ㉑ speech) */
export const AUDIO_ROUTE_SEGMENTS = ['transcriptions', 'speech'] as const;
export type AudioRouteSegment = (typeof AUDIO_ROUTE_SEGMENTS)[number];

/** INIT-01：既有 history 路由的显式有界恢复投影；不改变旧历史与分页语义。 */

export const HISTORY_RECOVERY_LIMITS = Object.freeze({ maxMessages: 256, defaultMessages: 128,
  maxBytes: 2_097_152, defaultBytes: 262_144, minBytes: 1_024 });
const sequence = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const HistoryRecoveryRequestSchema = z.object({
  projection: z.literal('recovery'), afterSeq: z.number().int().min(-1).max(Number.MAX_SAFE_INTEGER),
  expectedFirstSeq: sequence.optional(), minTerminalSeq: sequence.optional(),
  maxMessages: z.number().int().min(1).max(HISTORY_RECOVERY_LIMITS.maxMessages).default(HISTORY_RECOVERY_LIMITS.defaultMessages),
  maxBytes: z.number().int().min(HISTORY_RECOVERY_LIMITS.minBytes).max(HISTORY_RECOVERY_LIMITS.maxBytes).default(HISTORY_RECOVERY_LIMITS.defaultBytes),
}).strict().refine(value => value.minTerminalSeq === undefined || value.expectedFirstSeq !== undefined,
  { message: 'minTerminalSeq requires expectedFirstSeq' });
export type HistoryRecoveryRequest = z.infer<typeof HistoryRecoveryRequestSchema>;
export const HistoryRecoveryProjectionSchema = z.object({
  kind: z.literal('tansr-session-recovery-projection-v1'), sessionId: z.string().min(1),
  requestedAfterSeq: z.number().int().min(-1).max(Number.MAX_SAFE_INTEGER),
  requestedFirstSeq: sequence.nullable(), requestedMinTerminalSeq: sequence.nullable(),
  firstSeq: sequence, lastSeq: sequence, historyGeneration: sequence, historyLastSeq: sequence,
  messages: z.array(IRMessageSchema).max(HISTORY_RECOVERY_LIMITS.maxMessages),
  total: sequence, offset: sequence, nextOffset: sequence,
  windowComplete: z.literal(true), historyComplete: z.boolean(),
  terminal: z.object({ seq: sequence, type: z.enum(['turn.completed', 'turn.aborted']) }).strict().nullable(),
  status: z.enum(['idle', 'ended']),
}).strict().superRefine((value, context) => {
  const bad = (message: string) => context.addIssue({ code: 'custom', message });
  if (value.firstSeq > value.historyLastSeq || value.historyLastSeq > value.lastSeq) bad('Invalid epoch/history watermark');
  if (value.requestedFirstSeq !== null && value.requestedFirstSeq !== value.firstSeq) bad('Epoch changed');
  if (value.requestedMinTerminalSeq !== null && (value.requestedFirstSeq === null || value.requestedMinTerminalSeq < value.firstSeq || value.requestedMinTerminalSeq > value.historyLastSeq)) bad('Terminal request not covered');
  if (value.terminal && (value.terminal.seq < value.firstSeq || value.terminal.seq > value.historyLastSeq)) bad('Terminal event not covered');
  if (value.offset > value.nextOffset || value.nextOffset !== value.total || value.messages.length > value.nextOffset - value.offset || value.historyComplete !== (value.offset === 0)) bad('Invalid presentation window');
});
export type HistoryRecoveryProjection = z.infer<typeof HistoryRecoveryProjectionSchema>;

/** 受控截止待重放摘要与显式重放/丢弃合同。 */
export const PendingReplaySummarySchema = z.object({
  status: z.literal('replay_required'),
  turn: z.number().int().positive(),
  controlState: z.enum(['usage_limit_reached', 'turn_not_authorized']),
  dimension: z.enum(['input', 'output', 'authorization']),
  cutoffPhase: z.enum(['preflight', 'mid_stream']),
  hasExecutedTools: z.boolean(),
  executedTools: z.array(z.object({
    callId: z.string(),
    name: z.string(),
    readOnly: z.boolean().optional(),
  })),
  consumed: z.object({ inTokens: z.number().int().nonnegative(), outTokens: z.number().int().nonnegative() }).optional(),
  limits: z.object({ input: z.number().int().positive().nullable(), output: z.number().int().positive().nullable() }).optional(),
  remaining: z.object({ inTokens: z.number().int().nonnegative().nullable(), outTokens: z.number().int().nonnegative().nullable() }).optional(),
  reason: z.string().optional(),
  unblockAction: z.string().optional(),
  recordedAt: z.string(),
});
export type PendingReplaySummary = z.infer<typeof PendingReplaySummarySchema>;

export const ReplayPendingTurnBodySchema = z.object({
  acknowledgeSideEffects: z.boolean().optional(),
}).strict();
export type ReplayPendingTurnBody = z.infer<typeof ReplayPendingTurnBodySchema>;

export const ReplayPendingTurnResponseSchema = z.object({
  sessionId: z.string(),
  accepted: z.literal(true),
  turn: z.number().int().positive(),
});
export type ReplayPendingTurnResponse = z.infer<typeof ReplayPendingTurnResponseSchema>;

export const PendingReplayDiscardResponseSchema = z.object({
  sessionId: z.string(),
  discarded: z.boolean(),
});
export type PendingReplayDiscardResponse = z.infer<typeof PendingReplayDiscardResponseSchema>;
