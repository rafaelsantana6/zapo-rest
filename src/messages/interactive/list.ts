import { proto, type Proto } from 'zapo-js'
import type { z } from 'zod'
import type { SendListBodySchema } from '~/http/interactive-schemas'
import { reserveReplyIds } from './reply-ids'

// listMessage instead of a native-flow single_select: the latter did not render on iOS or Web.
export function buildList(input: z.infer<typeof SendListBodySchema>): Proto.IMessage {
  const allocateId = reserveReplyIds(input.sections.flatMap((section) => section.rows))
  return {
    listMessage: {
      description: input.body,
      ...(input.footer !== undefined ? { footerText: input.footer } : {}),
      buttonText: input.buttonText,
      listType: proto.Message.ListMessage.ListType.SINGLE_SELECT,
      sections: input.sections.map((section, sectionIndex) => ({
        title: section.title,
        rows: section.rows.map((row, rowIndex) => ({
          rowId: row.id ?? allocateId(`row_${sectionIndex + 1}_${rowIndex + 1}`),
          title: row.title,
          ...(row.description !== undefined ? { description: row.description } : {}),
        })),
      })),
    },
  }
}
