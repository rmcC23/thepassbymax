import { useState } from 'react';
import { Settings, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { toast } from 'sonner';

export default function WidgetCustomizer({ widgets, widgetList, updateWidget, reorderWidgets, resetToDefaults }) {
  const [open, setOpen] = useState(false);
  // Local draft — only committed on "Save"
  const [draft, setDraft] = useState([]);

  const handleOpen = () => {
    setDraft(widgetList.map(w => ({ ...w })));
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleToggle = (key, checked) => {
    setDraft(prev => prev.map(w => w.key === key ? { ...w, enabled: checked } : w));
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const reordered = Array.from(draft);
    const [moved] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, moved);
    setDraft(reordered);
  };

  const handleReset = () => {
    // Reset draft to defaults without saving
    import('../hooks/useDashboardWidgets.js').then(({ DEFAULT_WIDGET_ORDER }) => {
      setDraft(DEFAULT_WIDGET_ORDER.map(w => ({ ...w })));
    });
  };

  const handleSave = () => {
    // Commit all changes at once
    reorderWidgets(draft);
    toast.success('Dashboard layout saved');
    setOpen(false);
  };

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        onClick={handleOpen}
        className="rounded-xl"
        title="Customize widgets"
      >
        <Settings className="w-4 h-4" />
      </Button>

      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Customize Dashboard</DialogTitle>
            <DialogDescription>
              Toggle widgets on/off and drag to reorder. Changes apply when you save.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-80 overflow-y-auto py-4 pr-1">
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="widgets">
                {(provided) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="space-y-2"
                  >
                    {draft.map((widget, index) => (
                      <Draggable key={widget.key} draggableId={widget.key} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${
                              snapshot.isDragging
                                ? 'border-primary bg-muted shadow-lg'
                                : 'border-border hover:bg-muted/50'
                            }`}
                          >
                            <div
                              {...provided.dragHandleProps}
                              className="mr-2 text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing"
                            >
                              <GripVertical className="w-4 h-4" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-medium">{widget.label}</p>
                            </div>
                            <Switch
                              checked={widget.enabled}
                              onCheckedChange={(checked) => handleToggle(widget.key, checked)}
                              className="ml-4"
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          </div>

          <div className="flex gap-2 justify-between pt-4 border-t border-border">
            <Button variant="outline" onClick={handleReset} className="rounded-xl" size="sm">
              Reset to Defaults
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={handleClose} className="rounded-xl" size="sm">
                Cancel
              </Button>
              <Button onClick={handleSave} className="rounded-xl" size="sm">
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}