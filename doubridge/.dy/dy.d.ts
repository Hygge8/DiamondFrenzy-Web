// dy 的公共接口。tools/gen-api.mjs 从接口声明生成运行时白名单。
type Listener<T = void> = (event: T) => void;
type Callbacks<T = object> = {
  success?: Listener<T & { errMsg: string }>;
  fail?: Listener<{ errMsg: string; errNo?: number }>;
  complete?: Listener<Partial<T> & { errMsg: string; errNo?: number }>;
};

interface WindowSize { windowWidth: number; windowHeight: number }
export interface ShowOptions {
  query: Record<string, unknown>;
  /** 本次唤起互动内容的入口场景值。Feed 与详情的展示位置看 LifecycleState 的 scene。 */
  scene: string;
  refererInfo: { appId?: string; extraData?: Record<string, unknown> };
  showFrom: 0 | 10;
  launch_from?: string;
  location?: string;
}
/** 互动内容容器场景。"feed" 表示信息流，"detail" 表示详情页。 */
export type ContainerScene = 'feed' | 'detail';
/** onLifecycleChange 每次回调收到的状态。 */
export interface LifecycleState {
  /** 这次回调的原因：init 注册时的当前状态，show 回到前台，hide 切到后台，scene Feed 与详情页切换。 */
  readonly type: 'init' | 'show' | 'hide' | 'scene';
  /** 互动内容是否在前台。 */
  readonly visible: boolean;
  /** 当前在 Feed 还是详情页。还没拿到场景时为 null。 */
  readonly scene: ContainerScene | null;
  /** type 为 show 时带上抖音本次唤起互动内容的参数。 */
  readonly showOptions?: ShowOptions;
}
export interface SafeAreaRect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}
export interface SafeAreaSnapshot {
  readonly safeArea: SafeAreaRect;
  readonly avoidAreas: readonly SafeAreaRect[];
  readonly hasAvoidAreas: boolean;
}
interface GameTouch {
  identifier: number;
  screenX: number; screenY: number;
  clientX?: number; clientY?: number; pageX?: number; pageY?: number;
}
interface GameTouchEvent { touches: GameTouch[]; changedTouches: GameTouch[]; timeStamp: number }

interface KeyEvent { key: string; code: string; timeStamp: number }
interface GameMouseEvent { x: number; y: number; button: number; timeStamp: number }
interface GameMouseMoveEvent { x: number; y: number; movementX: number; movementY: number; timeStamp: number }
interface GameWheelEvent { deltaX: number; deltaY: number; deltaZ: number; x: number; y: number; timeStamp: number }

type MediaEvents<Names extends string> = {
  [K in `on${Names}` | `off${Names}`]: (callback: () => void) => void;
};
interface Playback {
  src: string;
  loop: boolean;
  autoplay: boolean;
  volume: number;
  readonly currentTime: number;
  readonly duration: number;
  play(): void;
  pause(): void;
  stop(): void;
  seek(seconds: number): void;
  destroy(): void;
}
type InnerAudio = Playback & MediaEvents<'Canplay' | 'Play' | 'Pause' | 'Stop' | 'Ended' | 'Waiting' | 'Seeking' | 'Seeked' | 'TimeUpdate'> & {
  readonly paused: boolean;
  readonly buffered: number;
  obeyMuteSwitch?: boolean;
  onError(callback: Listener<{ errMsg: string; errCode?: number }>): void;
  offError(callback: Listener<{ errMsg: string; errCode?: number }>): void;
};
type Video = Playback & MediaEvents<'Play' | 'Pause' | 'Stop' | 'Ended'> & {
  width: number;
  height: number;
  readonly videoWidth: number;
  readonly videoHeight: number;
  muted: boolean;
  playbackRate?: number;
  paintTo(canvas: GameCanvas, dx: number, dy: number, sx: number, sy: number, sw: number, sh: number): void;
  onCanplay(callback: Listener<number>): void;
  offCanplay(callback: Listener<number>): void;
  onCandraw(callback: Listener<number>): void;
  onError(callback: Listener<string>): void;
  offError(callback: Listener<string>): void;
  onTimeUpdate(callback: Listener<{ position: number; duration: number }>): void;
};
interface GameImage {
  src: string | ArrayBuffer;
  readonly width: number;
  readonly height: number;
  onload: (() => void) | null;
  onerror: ((error: unknown) => void) | null;
  addEventListener(event: 'load' | 'error', listener: Listener<unknown>): void;
  removeEventListener(event: 'load' | 'error', listener: Listener<unknown>): void;
}
type DrawSource = GameImage | GameCanvas | CanvasImageSource;
type DrawingContext = Omit<CanvasRenderingContext2D, 'canvas' | 'drawImage' | 'createPattern'> & {
  readonly canvas: GameCanvas;
  drawImage(source: DrawSource, dx: number, dy: number): void;
  drawImage(source: DrawSource, dx: number, dy: number, width: number, height: number): void;
  drawImage(source: DrawSource, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number): void;
  createPattern(source: DrawSource, repetition: string | null): CanvasPattern | null;
};
type CanvasExport = {
  x?: number; y?: number; width?: number; height?: number;
  destWidth?: number; destHeight?: number; quality?: number; fileType?: 'jpg' | 'png';
};
type GameGL<G> = G & {
  texImage2D(target: number, level: number, internalFormat: number, format: number, type: number, image: GameImage | GameCanvas | Video): void;
};
interface GameCanvas {
  width: number;
  height: number;
  getContext(type: '2d', options?: CanvasRenderingContext2DSettings): DrawingContext | null;
  getContext(type: 'webgl' | 'experimental-webgl', options?: WebGLContextAttributes): GameGL<WebGLRenderingContext> | null;
  getContext(type: 'webgl2', options?: WebGLContextAttributes): GameGL<WebGL2RenderingContext> | null;
  toDataURL(type?: string, quality?: number): string;
  toTempFilePath?(options: CanvasExport & Callbacks<{ tempFilePath: string }>): void;
  toTempFilePathSync?(options?: CanvasExport): string;
  dispose?(): void;
}
type GameAudio = Pick<HTMLAudioElement, 'src' | 'volume' | 'currentTime' | 'duration' | 'paused' | 'loop' | 'autoplay'> & {
  startTime: number;
  play(): void;
  pause(): void;
  stop(): void;
  oncanplay: (() => void) | null;
  onplay: (() => void) | null;
  onplaying: (() => void) | null;
  onpause: (() => void) | null;
  onstop: (() => void) | null;
  onended: (() => void) | null;
  onseeking: (() => void) | null;
  onseeked: (() => void) | null;
  onwaiting: (() => void) | null;
  onerror: ((error: { errMsg: string } | Event) => void) | null;
};
type GameAudioContext = Pick<AudioContext, 'destination' | 'sampleRate' | 'currentTime' | 'createAnalyser' | 'createGain' | 'createOscillator' | 'createBuffer' | 'createBufferSource'> & {
  createAudio(): GameAudio;
  createMediaElementSource(audio: GameAudio): MediaElementAudioSourceNode;
  decodeAudioData(audioData: ArrayBuffer): Promise<AudioBuffer>;
};
interface VideoFile { videoPath: string; videoDuration: number }
interface AudioTrack { audioPath: string; audioRange: [number, number]; videoRange: [number, number] }
interface ProgressTask { onProgressUpdate(callback: Listener<{ progress: number }>): void }
interface InteractiveButton {
  buttonid: string;
  show(): void;
  hide(): void;
  destroy(): void;
  onTap(callback: Listener<{ buttonid: string }>): void;
  offTap(callback: Listener<{ buttonid: string }>): void;
}
interface ButtonStyle {
  width: number; height: number; left: number; top: number;
  fontSize?: number; lineHeight?: number; textColor?: string; textAlign?: 'left' | 'center' | 'right';
  backgroundColor?: string; borderColor?: string; borderWidth?: number; borderRadius?: number;
}
interface GameBuffer {
  from(value: string, encoding?: 'utf8' | 'base64'): ArrayBuffer;
  toString(value: ArrayBuffer | Uint8Array, encoding?: 'utf8' | 'base64'): string;
}
export interface RequestSuccessResult {
  data: string | Record<string, unknown> | ArrayBuffer;
  statusCode: number;
  header: Record<string, string>;
}
export interface RequestTask {
  abort(): void;
}
export interface RequestOptions extends Callbacks<RequestSuccessResult> {
  url: string;
  data?: string | Record<string, unknown> | ArrayBuffer;
  header?: Record<string, string>;
  method?: 'OPTIONS' | 'GET' | 'HEAD' | 'POST' | 'PUT' | 'DELETE' | 'TRACE' | 'CONNECT';
  dataType?: 'json' | 'string' | 'text';
  responseType?: 'text' | 'arraybuffer';
  timeout?: number;
}

/** 渲染与画布 */
interface Rendering {
  createCanvas(): GameCanvas;
  createImage(): GameImage;
  createBuffer(): GameBuffer;
  inflate(buffer: ArrayBuffer, raw?: boolean): Uint8Array;
  loadFont(path: string): string | null;
  setPreferredFramesPerSecond(fps: number): void;
  onWindowResize(callback: Listener<WindowSize>): void;
  offWindowResize(callback: Listener<WindowSize>): void;
}

/** 音频和视频 */
interface Media {
  createInnerAudioContext(): InnerAudio;
  getAudioContext(): GameAudioContext;
  /** 官方参数表使用 audioParam，示例使用 audioParams。 */
  addAudioTrack(options: Callbacks<VideoFile> & {
    videoPath: string;
  } & ({ audioParam: AudioTrack[] } | { audioParams: AudioTrack[] })): ProgressTask;
  mergeVideo(options: Callbacks<VideoFile> & { videoPaths: string[] }): ProgressTask;
  chooseVideo(options: Callbacks<{ tempFilePath: string; width: number; height: number; duration: number; size: number }> & {
    sourceType?: ('album' | 'camera')[]; camera?: 'front' | 'back'; compressed?: boolean; maxDuration?: number;
  }): void;
  saveVideoToPhotosAlbum(options: Callbacks & { filePath: string }): void;
  onAudioInterruptionBegin(callback: Listener): void;
  offAudioInterruptionBegin(callback: Listener): void;
  onAudioInterruptionEnd(callback: Listener): void;
  offAudioInterruptionEnd(callback: Listener): void;
  createVideo(): Video;
  createOffscreenVideo(): Video;
}

/** 互动内容交互 */
interface GameInput {
  createInteractiveButton(options: Omit<Callbacks, 'success'> & {
    style: ButtonStyle; success?: Listener<InteractiveButton>;
  } & ({ type: 'text'; text: string } | { type: 'image'; image: string })): void;
  showModal(options: Callbacks<{ confirm: boolean; cancel: boolean }> & {
    title?: string; content?: string; showCancel?: boolean; cancelText?: string; confirmText?: string;
  }): void;
  showActionSheet(options: Callbacks<{ tapIndex: number }> & { itemList: string[] }): void;
  showToast(options: Callbacks & { title?: string; duration?: number; icon?: 'success' | 'loading' | 'none' | 'fail' }): void;
  hideToast(options?: Callbacks): void;
  showLoading(options: Callbacks & { title: string }): void;
  hideLoading(options?: Callbacks): void;
  onTouchStart(callback: Listener<GameTouchEvent>): void;
  offTouchStart(callback?: Listener<GameTouchEvent>): void;
  onTouchMove(callback: Listener<GameTouchEvent>): void;
  offTouchMove(callback?: Listener<GameTouchEvent>): void;
  onTouchEnd(callback: Listener<GameTouchEvent>): void;
  offTouchEnd(callback?: Listener<GameTouchEvent>): void;
  onTouchCancel(callback: Listener<GameTouchEvent>): void;
  offTouchCancel(callback?: Listener<GameTouchEvent>): void;
  onKeyDown(callback: Listener<KeyEvent>): void;
  offKeyDown(callback?: Listener<KeyEvent>): void;
  onKeyUp(callback: Listener<KeyEvent>): void;
  offKeyUp(callback?: Listener<KeyEvent>): void;
  onMouseDown(callback: Listener<GameMouseEvent>): void;
  offMouseDown(callback?: Listener<GameMouseEvent>): void;
  onMouseMove(callback: Listener<GameMouseMoveEvent>): void;
  offMouseMove(callback?: Listener<GameMouseMoveEvent>): void;
  onMouseUp(callback: Listener<GameMouseEvent>): void;
  offMouseUp(callback?: Listener<GameMouseEvent>): void;
  onWheel(callback: Listener<GameWheelEvent>): void;
  offWheel(callback?: Listener<GameWheelEvent>): void;
  requestPointerLock(): void;
  vibrateShort(options?: Callbacks): void;
  vibrateLong(options?: Callbacks): void;
}

/** 生命周期 */
interface Lifecycle {
  /**
   * 监听生命周期：注册时同步回调一次当前状态（type 为 init），之后切到后台、回到前台、
   * Feed 与详情页切换都回调同一个函数。同一个函数重复注册只算一次。
   */
  onLifecycleChange(callback: Listener<LifecycleState>): void;
  /** 传入注册时的函数取消这个监听；不传时取消全部生命周期监听。 */
  offLifecycleChange(callback?: Listener<LifecycleState>): void;
}

/** 互动内容容器 */
interface Container {
  getSafeArea(): SafeAreaSnapshot | null;
  onSafeAreaChange(callback: Listener<SafeAreaSnapshot>): void;
  offSafeAreaChange(callback: Listener<SafeAreaSnapshot>): void;
  deferFeedReady(): () => void;
}

/** 网络 */
interface Network {
  request(options: RequestOptions): RequestTask | void;
}

export interface SafeAreaSubscription {
  readonly supportsChanges: boolean;
  unsubscribe(): void;
}
/** logid：服务端回包带的 x-tt-logid，排查时交给平台 */
export type ArchiveFailure = { ok: false; code: number; message: string; logid?: string };
export type LoadResult = ArchiveFailure | { ok: true; code: 0; exist: boolean; archive: string | null; updateTime: number | null; logid?: string };
export type SaveResult = ArchiveFailure | { ok: true; code: 0; updateTime: number; logid?: string };

export interface GameExtra {
  watchSafeArea(callback: (value: SafeAreaSnapshot | null) => void): SafeAreaSubscription;
  refreshSafeArea(): SafeAreaSnapshot | null;
  getLongArticleInfo(): Promise<{ aid: string }>;
  /** 历史自绘入口切页接口；当前固定使用框架主按钮进入详情。 */
  enterDetail(): Promise<void>;
  /** 在外竖里竖、外横里竖、外竖里横的 Feed 场景中控制框架主按钮显隐；外横里横必须常驻，禁止调用。 */
  setBtnVisibility(show: boolean): Promise<void>;
  reportFirstSceneReady(costTimeMs: number): Promise<void>;
  loadArchive(): Promise<LoadResult>;
  saveArchive(archive: string): Promise<SaveResult>;
}

// 宿主版本、设备和浏览器会影响方法可用性。
type Core = Pick<Rendering, 'createCanvas' | 'createImage'> &
  Pick<GameInput, Extract<keyof GameInput, `${'on' | 'off'}Touch${string}`>> & Lifecycle & Container;
export type Dy = Readonly<GameExtra & Core & Partial<Rendering & Media & GameInput & Network>>;
declare global {
  const dy: Dy;
  interface Window { readonly dy: Dy }
}
declare const sdk: Dy;
export default sdk;
