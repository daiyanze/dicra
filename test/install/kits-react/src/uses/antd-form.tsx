import { Button, Form } from "antd";
import { DateRange, MultiSelect, type Filter } from "dicranum/react";

const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];
interface Report { status: string[]; days: Filter }

export function AntdReportForm({ send }: { send: (report: Report) => void }) {
  const [form] = Form.useForm<Report>();
  return (
    <Form form={form} name="report" onFinish={send} scrollToFirstError={{ focus: true }}>
      {/* the form keeps a plain list, and the field takes { in: [...] } */}
      <Form.Item name="status" label="Status" rules={[{ required: true, message: "Choose at least one" }]}
        getValueProps={(list?: string[]) => ({ value: { in: list } })} getValueFromEvent={(f: Filter) => f.in}>
        <MultiSelect label="Status" hideLabel items={kinds} />
      </Form.Item>
      {/* required alone lets {} pass: that is what the field gives once it was cleared */}
      <Form.Item name="days" label="Days" required rules={[{
        validator: (_, d?: Filter) => d?.from && d.to ? Promise.resolve() : Promise.reject(new Error("Choose the first and the last day")),
      }]}>
        <DateRange label="Days" hideLabel />
      </Form.Item>
      <Button type="primary" htmlType="submit">Send</Button>
      <Button onClick={() => form.resetFields()}>Reset</Button>
    </Form>
  );
}
