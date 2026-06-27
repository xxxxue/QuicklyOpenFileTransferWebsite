import { useState, type PropsWithChildren } from "react";
import reactSvg from "./assets/react.svg";
import { computer, filesystem, os } from "@neutralinojs/lib";
import axios from "axios";
import { useRequest } from "ahooks";

type IIpList = { name: string; value: string }[];

function App() {
  const [ipList, setIpList] = useState<IIpList>([]);
  const [portNumber, setPortNumber] = useState<number>(8081);

  let activeIpListReq = useRequest(
    async (ip: string) => {
      let ipArr = ip.split(".");
      let currentInt = Number(ipArr[3]);
      let startInt = 0;
      let endInt = 0;
      // 只获取同一段的设备
      if (0 <= currentInt && currentInt < 100) {
        startInt = 0;
        endInt = 100;
      } else if (100 <= currentInt && currentInt < 200) {
        startInt = 100;
        endInt = 200;
      } else if (200 <= currentInt && currentInt < 300) {
        startInt = 200;
        endInt = 255;
      }
      let tasks = [];
      let task = async (s: string) => {
        let url = `http://${s}`;
        let r = await axios.get(url, {
          timeout: 1000,
          headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
            Expires: 0,
          },
        });
        if (r.status == 200) {
          return url;
        }
        return undefined;
      };
      let ipStartStr = ipArr.slice(0, 3).join(".");
      // console.log(
      //   `${ipStartStr}.${startInt}:${portNumber} ___ ${ipStartStr}.${endInt}:${portNumber}`,
      // );
      for (let i = startInt; i < endInt; i++) {
        tasks.push(task(`${ipStartStr}.${i}:${portNumber}`));
      }
      // 批量发出请求，1秒内返回结果
      let res = await Promise.allSettled(tasks);
      let r = res
        .map((v) => {
          // 只获取成功的 Promise
          if (v.status == "fulfilled") {
            return v.value;
          }
        })
        .filter((v) => v != undefined);
      // console.log(r);
      if (r.length == 0) {
        r.push("无");
      }
      return r;
    },
    {
      manual: true,
    },
  );

  let showComputerInfo = async () => {
    let res: IIpList = [];

    let info = await computer.getNetworkInterfaces();

    for (const key in info) {
      if (!Object.hasOwn(info, key)) continue;

      // 跳过一些名称
      if (key.toLowerCase().includes("vmware")) {
        continue;
      }

      const item: {
        ipv4?: string;
        ipv6?: string;
        isInternal: boolean;
        mac: string;
      }[] = info[key] as any;

      for (let i = 0; i < item.length; i++) {
        let child = item[i];
        if (child.isInternal || child.ipv6) {
          continue;
        }
        // 找到 ipv4 后中断循环
        if (child.ipv4) {
          res.push({
            name: key,
            value: child.ipv4,
          });
          break;
        }
      }
    }

    setIpList(res);
  };

  return (
    <div className="page">
      <div className="menu-box space-y">
        <div>
          <img src={reactSvg} />
        </div>
        <div>
          <Button onClick={showComputerInfo}>获取本地 IP</Button>
        </div>
        <div className="space-x">
          <input
            style={{ width: 100 }}
            type="number"
            value={portNumber}
            onChange={(v) => {
              setPortNumber(Number(v.target.value));
            }}
          />
        </div>
        <div className="space-x">
          <Button onClick={() => setPortNumber(8081)}>MT 管理器 8081</Button>
          <Button onClick={() => setPortNumber(2333)}>文件闪传 2333</Button>
        </div>
      </div>
      <div className="url-box">
        {ipList.map((v) => {
          return (
            <div className="space-x">
              <span> {v.name}</span>
              <Button
                key={v.name}
                onClick={() => {
                  activeIpListReq.runAsync(v.value);
                }}
              >
                {v.value}
              </Button>
            </div>
          );
        })}
      </div>
      <div className="url-box">
        {activeIpListReq.loading ? (
          <span>loading...</span>
        ) : (
          activeIpListReq.data?.map((v) => {
            return (
              <Button
                key={v}
                onClick={async () => {
                  if (v.startsWith("http")) {
                    os.open(v);
                  }
                }}
              >
                {v}
              </Button>
            );
          })
        )}
      </div>
    </div>
  );
}

function Button(props: PropsWithChildren<{ onClick: () => void }>) {
  return (
    <button style={{ width: "fit-content" }} onClick={props.onClick}>
      {props.children}
    </button>
  );
}

export default App;
