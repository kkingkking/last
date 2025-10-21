import { useState } from 'react';
import { Command } from '../App';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Mic, Square, Play, Trash2, Plus, GripVertical, Edit2, Check, X } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface CommandManagerProps {
  commands: Command[];
  setCommands: React.Dispatch<React.SetStateAction<Command[]>>;
}

interface SortableCommandItemProps {
  command: Command;
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onPlayAudio: () => void;
  onDelete: () => void;
  onUpdateTrainingCount: (count: number) => void;
}

function SortableCommandItem({
  command,
  isRecording,
  onStartRecording,
  onStopRecording,
  onPlayAudio,
  onDelete,
  onUpdateTrainingCount,
}: SortableCommandItemProps) {
  const [isEditingCount, setIsEditingCount] = useState(false);
  const [editCount, setEditCount] = useState(command.trainingCount.toString());

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: command.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleSaveCount = () => {
    const count = parseInt(editCount) || 0;
    onUpdateTrainingCount(Math.max(0, count));
    setIsEditingCount(false);
  };

  const handleCancelEdit = () => {
    setEditCount(command.trainingCount.toString());
    setIsEditingCount(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 p-4 border rounded-lg bg-white"
    >
      {/* 拖拽手柄 */}
      <button
        className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-5 h-5" />
      </button>

      {/* 指令信息 */}
      <div className="flex-1">
        <p>{command.name}</p>
        <div className="flex items-center gap-2 mt-1">
          {command.audioUrl ? (
            <p className="text-sm text-green-600">✓ 已录音</p>
          ) : (
            <p className="text-sm text-orange-600">⚠️ 未录音</p>
          )}
          <span className="text-gray-300">|</span>
          {isEditingCount ? (
            <div className="flex items-center gap-1">
              <Input
                type="number"
                value={editCount}
                onChange={(e) => setEditCount(e.target.value)}
                className="w-20 h-6 text-sm"
                min="0"
                autoFocus
              />
              <Button
                onClick={handleSaveCount}
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0"
              >
                <Check className="w-3 h-3 text-green-600" />
              </Button>
              <Button
                onClick={handleCancelEdit}
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0"
              >
                <X className="w-3 h-3 text-red-600" />
              </Button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditingCount(true)}
              className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              训练 {command.trainingCount} 次
              <Edit2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="flex items-center gap-2">
        {isRecording ? (
          <Button
            onClick={onStopRecording}
            variant="destructive"
            size="sm"
          >
            <Square className="w-4 h-4 mr-2" />
            停止
          </Button>
        ) : (
          <Button
            onClick={onStartRecording}
            variant="outline"
            size="sm"
          >
            <Mic className="w-4 h-4 mr-2" />
            {command.audioUrl ? '重录' : '录音'}
          </Button>
        )}

        {command.audioUrl && (
          <Button
            onClick={onPlayAudio}
            variant="outline"
            size="sm"
          >
            <Play className="w-4 h-4" />
          </Button>
        )}

        <Button
          onClick={onDelete}
          variant="ghost"
          size="sm"
        >
          <Trash2 className="w-4 h-4 text-red-500" />
        </Button>
      </div>
    </div>
  );
}

export function CommandManager({ commands, setCommands }: CommandManagerProps) {
  const [newCommandName, setNewCommandName] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [recordingCommandId, setRecordingCommandId] = useState<string | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordingError, setRecordingError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const addCommand = () => {
    if (newCommandName.trim()) {
      const newCommand: Command = {
        id: Date.now().toString(),
        name: newCommandName.trim(),
        trainingCount: 0,
        order: commands.length,
      };
      setCommands([...commands, newCommand]);
      setNewCommandName('');
      setIsDialogOpen(false);
    }
  };

  const deleteCommand = (id: string) => {
    setCommands(commands.filter(cmd => cmd.id !== id));
  };

  const updateTrainingCount = (id: string, count: number) => {
    setCommands(commands.map(cmd =>
      cmd.id === id ? { ...cmd, trainingCount: count } : cmd
    ));
  };

  const startRecording = async (commandId: string) => {
    try {
      setRecordingError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const audioChunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        const audioUrl = URL.createObjectURL(audioBlob);

        setCommands(commands.map(cmd =>
          cmd.id === commandId
            ? { ...cmd, audioBlob, audioUrl }
            : cmd
        ));

        stream.getTracks().forEach(track => track.stop());
        setRecordingCommandId(null);
      };

      recorder.start();
      setMediaRecorder(recorder);
      setRecordingCommandId(commandId);
    } catch (error) {
      setRecordingError('无法访问麦克风。请在浏览器设置中允许麦克风权限，然后刷新页面重试。');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
      setMediaRecorder(null);
    }
  };

  const playAudio = (audioUrl: string) => {
    const audio = new Audio(audioUrl);
    audio.play();
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = commands.findIndex(cmd => cmd.id === active.id);
      const newIndex = commands.findIndex(cmd => cmd.id === over.id);

      const newCommands = arrayMove(commands, oldIndex, newIndex);
      // 更新order字段
      const updatedCommands = newCommands.map((cmd, index) => ({
        ...cmd,
        order: index,
      }));
      setCommands(updatedCommands);
    }
  };

  // 按order排序
  const sortedCommands = [...commands].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-4">
      {recordingError && (
        <Alert variant="destructive">
          <AlertDescription>{recordingError}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>训练指令列表</CardTitle>
          <CardDescription>
            添加训练指令、录制语音、记录训练次数。可拖动调整顺序
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {sortedCommands.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                暂无训练指令，请添加指令开始使用
              </p>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={sortedCommands.map(cmd => cmd.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {sortedCommands.map((command) => (
                    <SortableCommandItem
                      key={command.id}
                      command={command}
                      isRecording={recordingCommandId === command.id}
                      onStartRecording={() => startRecording(command.id)}
                      onStopRecording={stopRecording}
                      onPlayAudio={() => playAudio(command.audioUrl!)}
                      onDelete={() => deleteCommand(command.id)}
                      onUpdateTrainingCount={(count) => updateTrainingCount(command.id, count)}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            )}
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full mt-4">
                <Plus className="w-4 h-4 mr-2" />
                添加指令
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>添加新指令</DialogTitle>
                <DialogDescription>
                  输入训练指令名称，如"投篮"、"突破"、"转身"等
                </DialogDescription>
              </DialogHeader>
              <div className="py-4">
                <Input
                  placeholder="指令名称"
                  value={newCommandName}
                  onChange={(e) => setNewCommandName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCommand()}
                />
              </div>
              <DialogFooter>
                <Button onClick={addCommand}>添加</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
