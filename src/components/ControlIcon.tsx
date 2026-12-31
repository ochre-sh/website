type IconName = "play" | "pause" | "stop" | "right" | "left" | "up" | "replay" | "down" | "diagonal" | "expand" | "copy" | "check";
const paths: Record<IconName,string> = {
  play:"M6 4 20 12 6 20Z",
  pause:"M8 5v14M16 5v14",
  stop:"M5 5h14v14H5z",
  right:"M4 12h16m-7-7 7 7-7 7",
  left:"M20 12H4m7-7-7 7 7 7",
  up:"M12 20V4m-7 7 7-7 7 7",
  replay:"M4 11a8 8 0 1 1 2 7M4 4v7h7",
  down:"M12 5v14m-6-6 6 6 6-6",
  diagonal:"M6 18 18 6M8 6h10v10",
  expand:"M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4",
  copy:"M8 8h11v12H8zM5 16H4V4h12v1",
  check:"m5 12 4 4L19 6",
};
export default function ControlIcon({name}:{name:IconName}){
  return <svg className="control-icon" aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path fill={name==="play"||name==="stop"?"currentColor":"none"} d={paths[name]}/></svg>;
}
