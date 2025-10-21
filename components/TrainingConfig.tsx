import { Command, TrainingSettings, CommandConfig } from '../App';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Slider } from './ui/slider';
import { Play, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';

interface TrainingConfigProps {
  commands: Command[];
  trainingSettings: TrainingSettings;
  setTrainingSettings: React.Dispatch<React.SetStateAction<TrainingSettings>>;
  onStartTraining: () => void;
}

export function TrainingConfig({
  commands,
  trainingSettings,
  setTrainingSettings,
  onStartTraining,
}: TrainingConfigProps) {
  const updateCommandConfig = (commandId: string, value: number) => {
    const existingConfig = trainingSettings.commandConfigs.find(c => c.commandId === commandId);
    
    if (existingConfig) {
      setTrainingSettings({
        ...trainingSettings,
        commandConfigs: trainingSettings.commandConfigs.map(c =>
          c.commandId === commandId ? { ...c, count: value } : c
        ),
      });
    } else {
      const newConfig: CommandConfig = {
        commandId,
        count: value,
      };
      setTrainingSettings({
        ...trainingSettings,
        commandConfigs: [...trainingSettings.commandConfigs, newConfig],
      });
    }
  };

  const getCommandConfig = (commandId: string): CommandConfig => {
    return trainingSettings.commandConfigs.find(c => c.commandId === commandId) || {
      commandId,
      count: 1,
    };
  };

  const canStartTraining = () => {
    if (commands.length === 0) return false;
    
    const configuredCommands = trainingSettings.commandConfigs.filter(c => c.count > 0);
    if (configuredCommands.length === 0) return false;
    
    const hasRecordedAudio = configuredCommands.every(config => {
      const command = commands.find(cmd => cmd.id === config.commandId);
      return command?.audioUrl;
    });
    
    return hasRecordedAudio;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}分${secs}秒`;
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>训练总设置</CardTitle>
          <CardDescription>设置训练的总时长和指令间隔</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>训练时长: {formatTime(trainingSettings.duration)}</Label>
            <Slider
              value={[trainingSettings.duration]}
              onValueChange={([value]) => setTrainingSettings({ ...trainingSettings, duration: value })}
              min={60}
              max={1800}
              step={30}
            />
            <p className="text-sm text-gray-500">范围: 1分钟 - 30分钟</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>指令间最小间隔 (秒)</Label>
              <Input
                type="number"
                value={trainingSettings.minBreakTime}
                onChange={(e) => setTrainingSettings({
                  ...trainingSettings,
                  minBreakTime: parseInt(e.target.value) || 0
                })}
                min={1}
              />
            </div>
            <div className="space-y-2">
              <Label>指令间最大间隔 (秒)</Label>
              <Input
                type="number"
                value={trainingSettings.maxBreakTime}
                onChange={(e) => setTrainingSettings({
                  ...trainingSettings,
                  maxBreakTime: parseInt(e.target.value) || 0
                })}
                min={1}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>指令配置</CardTitle>
          <CardDescription>
            设置每个指令在训练中出现的次数
          </CardDescription>
        </CardHeader>
        <CardContent>
          {commands.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              请先在"指令管理"中添加训练指令
            </p>
          ) : (
            <div className="space-y-4">
              {[...commands].sort((a, b) => a.order - b.order).map((command) => {
                const config = getCommandConfig(command.id);
                return (
                  <div key={command.id} className="p-4 border rounded-lg bg-white space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p>{command.name}</p>
                        {!command.audioUrl && (
                          <p className="text-sm text-orange-600">⚠️ 未录音</p>
                        )}
                      </div>
                      <span className="text-sm text-gray-500">{config.count} 次</span>
                    </div>

                    <Slider
                      value={[config.count]}
                      onValueChange={([value]) => updateCommandConfig(command.id, value)}
                      min={0}
                      max={30}
                      step={1}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {!canStartTraining() && commands.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            请确保：1) 至少有一个指令的出现次数大于0；2) 所有使用的指令都已录音
          </AlertDescription>
        </Alert>
      )}

      <Button
        onClick={onStartTraining}
        disabled={!canStartTraining()}
        className="w-full"
        size="lg"
      >
        <Play className="w-5 h-5 mr-2" />
        开始训练
      </Button>
    </div>
  );
}
