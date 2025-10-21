import { useState, useEffect } from "react";
import { CommandManager } from "./components/CommandManager";
import { TrainingConfig } from "./components/TrainingConfig";
import { TrainingSession } from "./components/TrainingSession";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "./components/ui/tabs";
import { Activity } from "lucide-react";
import { loadCommands, saveCommands } from "./utils/storage";

export interface Command {
  id: string;
  name: string;
  audioBlob?: Blob;
  audioUrl?: string;
  trainingCount: number; // 累计训练次数
  order: number; // 排序顺序
}

export interface CommandConfig {
  commandId: string;
  count: number; // 训练中出现次数
}

export interface TrainingSettings {
  duration: number; // 训练总时长（秒）
  minBreakTime: number; // 指令间最小间隔
  maxBreakTime: number; // 指令间最大间隔
  commandConfigs: CommandConfig[];
}

export default function App() {
  // 从localStorage加载数据
  const [commands, setCommands] = useState<Command[]>(() =>
    loadCommands(),
  );

  const [trainingSettings, setTrainingSettings] =
    useState<TrainingSettings>(() => {
      const saved = localStorage.getItem("basketball-settings");
      return saved
        ? JSON.parse(saved)
        : {
            duration: 300, // 默认5分钟
            minBreakTime: 5,
            maxBreakTime: 30,
            commandConfigs: [],
          };
    });

  const [isTraining, setIsTraining] = useState(false);

  // 保存commands到localStorage（异步，包含音频）
  useEffect(() => {
    saveCommands(commands);
  }, [commands]);

  // 保存trainingSettings到localStorage
  useEffect(() => {
    localStorage.setItem(
      "basketball-settings",
      JSON.stringify(trainingSettings),
    );
  }, [trainingSettings]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-blue-50 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-orange-500 p-3 rounded-full">
            <Activity className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-orange-600">篮球训练助手</h1>
            <p className="text-gray-600">
              自定义训练指令，提升训练效果
            </p>
          </div>
        </div>

        {!isTraining ? (
          <Tabs defaultValue="commands" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="commands">
                指令管理
              </TabsTrigger>
              <TabsTrigger value="training">
                训练设置
              </TabsTrigger>
            </TabsList>

            <TabsContent value="commands">
              <CommandManager
                commands={commands}
                setCommands={setCommands}
              />
            </TabsContent>

            <TabsContent value="training">
              <TrainingConfig
                commands={commands}
                trainingSettings={trainingSettings}
                setTrainingSettings={setTrainingSettings}
                onStartTraining={() => setIsTraining(true)}
              />
            </TabsContent>
          </Tabs>
        ) : (
          <TrainingSession
            commands={commands}
            trainingSettings={trainingSettings}
            onEndTraining={() => setIsTraining(false)}
            setCommands={setCommands}
          />
        )}
      </div>
    </div>
  );
}